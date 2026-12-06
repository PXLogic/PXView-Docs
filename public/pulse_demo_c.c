#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>
#include <inttypes.h>

enum { CH_DATA = 0 };
enum { ANN_WIDTH = 0, NUM_ANN };

typedef struct {
    int out_ann;
} pulse_demo_state;

static struct srd_channel channels[] = {
    {"data", "Data", "Pulse input", 0, SRD_CHANNEL_SDATA, NULL},
};
static const char *inputs[] = {"logic", NULL};
static const char *tags[] = {"Util", NULL};
static const char *labels[][3] = {
    {"", "width", "High pulse width"},
};
static const int width_classes[] = {ANN_WIDTH};
static const struct srd_c_ann_row rows[] = {
    {"width", "Width", width_classes, 1},
};

static void pulse_demo_reset(struct srd_decoder_inst *di)
{
    pulse_demo_state *s = c_decoder_get_private(di);
    if (!s) {
        s = calloc(1, sizeof(*s));
        if (!s)
            return;
        c_decoder_set_private(di, s);
    }
    s->out_ann = -1;
}

static void pulse_demo_start(struct srd_decoder_inst *di)
{
    pulse_demo_state *s = c_decoder_get_private(di);
    if (s)
        s->out_ann = c_reg_out(di, SRD_OUTPUT_ANN, "pulse_demo");
}

static void pulse_demo_decode(struct srd_decoder_inst *di)
{
    pulse_demo_state *s = c_decoder_get_private(di);
    if (!s || s->out_ann < 0)
        return;

    while (1) {
        if (c_wait(di, CW_R(CH_DATA), CW_END) != SRD_OK)
            return;
        uint64_t ss = di_samplenum(di);

        if (c_wait(di, CW_F(CH_DATA), CW_END) != SRD_OK)
            return;
        uint64_t es = di_samplenum(di);

        if (es <= ss)
            continue;

        char text[64];
        snprintf(text, sizeof(text), "%" PRIu64 " samples", es - ss);
        c_put(di, ss, es, s->out_ann, ANN_WIDTH, text);
    }
}

static void pulse_demo_destroy(struct srd_decoder_inst *di)
{
    free(c_decoder_get_private(di));
    c_decoder_set_private(di, NULL);
}

C_DECODER_DEFINE(pulse_demo,
    .id = "pulse_demo_c",
    .name = "Pulse demo(C)",
    .longname = "High pulse width demo (C)",
    .desc = "Measure high pulse width in samples.",
    .license = "gplv2+",
    .channels = channels,
    .num_channels = 1,
    .inputs = inputs,
    .num_inputs = 1,
    .tags = tags,
    .num_tags = 1,
    .ann_labels = labels,
    .num_annotations = NUM_ANN,
    .annotation_rows = rows,
    .num_annotation_rows = 1,
    .state_size = sizeof(pulse_demo_state),
    .reset = pulse_demo_reset,
    .start = pulse_demo_start,
    .decode = pulse_demo_decode,
    .destroy = pulse_demo_destroy
)
