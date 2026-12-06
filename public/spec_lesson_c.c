#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>

enum { CLK, DATA, CS };
enum { CMD, LEN, PAYLOAD, CHECK, FRAME, ERROR };
typedef struct {
    int out, active, bad;
    unsigned bits, byte, index, length, check;
    uint64_t frame_ss, byte_ss;
} state;
static struct srd_channel channels[] = {
    {"clk","CLK","Clock",CLK,SRD_CHANNEL_SCLK,NULL},
    {"data","DATA","Data",DATA,SRD_CHANNEL_SDATA,NULL},
    {"cs","CS","Frame select",CS,SRD_CHANNEL_COMMON,NULL},
};
static const char *inputs[]={"logic",NULL}, *tags[]={"Util",NULL};
static const char *labels[][3]={
    {"","cmd","Command"},{"","len","Length"},{"","data","Payload"},
    {"","check","Checksum"},{"","frame","Frame"},{"","error","Error"},
};
static const int fields[]={0,1,2,3}, frames[]={4,5};
static const struct srd_c_ann_row rows[]={
    {"fields","Fields",fields,4},{"frames","Frames",frames,2},
};
static void reset(struct srd_decoder_inst *di)
{
    state *s=c_decoder_get_private(di);
    if (!s) {
        s=calloc(1,sizeof(*s));
        if (!s) return;
        c_decoder_set_private(di,s);
    }
    *s=(state){.out=-1};
}
static void start(struct srd_decoder_inst *di)
{
    state *s=c_decoder_get_private(di);
    if (s) s->out=c_reg_out(di,SRD_OUTPUT_ANN,"spec_lesson");
}
static void destroy(struct srd_decoder_inst *di)
{
    free(c_decoder_get_private(di));
    c_decoder_set_private(di,NULL);
}
static void begin_frame(state *s,uint64_t t)
{
    s->active=1; s->frame_ss=t; s->bad=0;
    s->bits=s->byte=s->index=s->length=s->check=0;
}
static void accept_byte(struct srd_decoder_inst *di,state *s,
                        uint64_t ss,uint64_t es,unsigned value)
{
    char text[32];
    unsigned i=s->index++;
    if (i==0) {
        snprintf(text,sizeof(text),"CMD: 0x%02X",value);
        c_put(di,ss,es,s->out,CMD,text);
        s->check=value;
    } else if (i==1) {
        s->length=value;
        snprintf(text,sizeof(text),"LEN: %u",value);
        c_put(di,ss,es,s->out,LEN,text);
        s->check^=value;
        if (value>4) {
            s->bad=1;
            c_put(di,ss,es,s->out,ERROR,"Invalid length");
        }
    } else if (i<2+s->length) {
        snprintf(text,sizeof(text),"DATA: 0x%02X",value);
        c_put(di,ss,es,s->out,PAYLOAD,text);
        s->check^=value;
    } else if (i==2+s->length) {
        snprintf(text,sizeof(text),"XOR: 0x%02X",value);
        c_put(di,ss,es,s->out,CHECK,text);
        if (s->check!=value) {
            s->bad=1;
            c_put(di,ss,es,s->out,ERROR,"Checksum mismatch");
        }
    } else {
        s->bad=1;
        c_put(di,ss,es,s->out,ERROR,"Extra byte");
    }
}
static void finish_frame(struct srd_decoder_inst *di,state *s,uint64_t t)
{
    if (!s->bad) {
        if (s->bits || s->index!=s->length+3)
            c_put(di,s->frame_ss,t,s->out,ERROR,"Truncated frame");
        else
            c_put(di,s->frame_ss,t,s->out,FRAME,"Frame OK");
    }
    s->active=0;
}
static void decode(struct srd_decoder_inst *di)
{
    state *s=c_decoder_get_private(di);
    if (!s || s->out<0) return;
    if (c_wait(di,CW_SKIP(0),CW_END)!=SRD_OK) return;
    while (1) {
        if (c_wait(di,CW_E(CS),CW_OR,CW_R(CLK),CW_L(CS),CW_END)!=SRD_OK) return;
        uint64_t t=di_samplenum(di);
        if (di_matched(di)&1) {
            if (c_pin(di,CS)) {
                if (s->active) finish_frame(di,s,t);
            } else begin_frame(s,t);
            continue;
        }
        if (!s->active || s->bad) continue;
        if (!s->bits) s->byte_ss=t;
        s->byte=(s->byte<<1)|c_pin(di,DATA);
        if (++s->bits==8) {
            accept_byte(di,s,s->byte_ss,t,s->byte);
            s->bits=s->byte=0;
        }
    }
}
C_DECODER_DEFINE(spec_lesson,
    .id="spec_lesson_c",.name="Spec lesson (C)",
    .longname="Teaching framed serial protocol (C)",
    .desc="Decode command, length, payload and XOR checksum.",
    .license="gplv2+",.channels=channels,.num_channels=3,
    .inputs=inputs,.num_inputs=1,.tags=tags,.num_tags=1,
    .ann_labels=labels,.num_annotations=6,
    .annotation_rows=rows,.num_annotation_rows=2,
    .state_size=sizeof(state),.reset=reset,.start=start,
    .decode=decode,.destroy=destroy
)
