#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    int out_ann, out_proto;
} byte_state;

static struct srd_channel channels[] = {
    {"clk", "CLK", "Clock", 0, SRD_CHANNEL_SCLK, NULL},
    {"data", "DATA", "Data", 1, SRD_CHANNEL_SDATA, NULL},
};
static const char *inputs[] = {"logic", NULL};
static const char *outputs[] = {"stack_byte", NULL};
static const char *tags[] = {"Util", NULL};
static const char *labels[][3] = {{"", "byte", "Byte"}};
static const int classes[] = {0};
static const struct srd_c_ann_row rows[] = {
    {"bytes", "Bytes", classes, 1},
};

static void reset(struct srd_decoder_inst *di)
{
    byte_state *s = c_decoder_get_private(di);
    if (!s) {
        s = calloc(1, sizeof(*s));
        if (!s) return;
        c_decoder_set_private(di, s);
    }
    s->out_ann = s->out_proto = -1;
}

static void start(struct srd_decoder_inst *di)
{
    byte_state *s = c_decoder_get_private(di);
    if (!s) return;
    s->out_ann = c_reg_out(di, SRD_OUTPUT_ANN, "stack_byte");
    s->out_proto = c_reg_out(di, SRD_OUTPUT_PROTO, "stack_byte");
}

static void decode(struct srd_decoder_inst *di)
{
    byte_state *s = c_decoder_get_private(di);
    if (!s || s->out_ann < 0 || s->out_proto < 0) return;
    while (1) {
        unsigned value = 0;
        uint64_t ss = 0;
        for (int i = 0; i < 8; ++i) {
            if (c_wait(di, CW_R(0), CW_END) != SRD_OK) return;
            if (!i) ss = di_samplenum(di);
            value = (value << 1) | c_pin(di, 1);
        }
        uint64_t es = di_samplenum(di);
        char text[16];
        snprintf(text, sizeof(text), "0x%02X", value);
        c_put(di, ss, es, s->out_ann, 0, text);
        c_proto(di, ss, es, s->out_proto, "BYTE", C_U8(value), C_END);
    }
}

static void destroy(struct srd_decoder_inst *di)
{
    free(c_decoder_get_private(di));
    c_decoder_set_private(di, NULL);
}

C_DECODER_DEFINE(stack_byte,
    .id = "stack_byte_c", .name = "Stack byte (C)",
    .longname = "Stack byte source (C)", .desc = "Emit byte events.",
    .license = "gplv2+",
    .channels = channels, .num_channels = 2,
    .inputs = inputs, .num_inputs = 1,
    .outputs = outputs, .num_outputs = 1,
    .tags = tags, .num_tags = 1,
    .ann_labels = labels, .num_annotations = 1,
    .annotation_rows = rows, .num_annotation_rows = 1,
    .state_size = sizeof(byte_state),
    .reset = reset, .start = start, .decode = decode, .destroy = destroy
)
