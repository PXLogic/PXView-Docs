#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

typedef struct { int out; } lesson_state;
static struct srd_channel channels[] = {
    {"scl", "SCL", "SCL", 0, SRD_CHANNEL_SCLK, NULL},
    {"sda", "SDA", "SDA", 1, SRD_CHANNEL_SDATA, NULL}
};
static const char *inputs[] = {"logic", NULL};
static const char *tags[] = {"Util", NULL};
static const char *labels[][3] = {
    {"", "start", "Start"},
    {"", "address", "Address"},
    {"", "data", "Data"},
    {"", "ack", "ACK/NACK"},
    {"", "stop", "Stop"}
};
static const int row_0[] = {0};
static const int row_1[] = {1};
static const int row_2[] = {2};
static const int row_3[] = {3};
static const int row_4[] = {4};
static const struct srd_c_ann_row rows[] = {
    {"start", "Start", row_0, 1},
    {"address", "Address", row_1, 1},
    {"data", "Data", row_2, 1},
    {"ack", "ACK/NACK", row_3, 1},
    {"stop", "Stop", row_4, 1}
};

static void reset(struct srd_decoder_inst *di)
{
    lesson_state *s = c_decoder_get_private(di);
    if (!s) {
        s = calloc(1, sizeof(*s));
        if (!s) return;
        c_decoder_set_private(di, s);
    }
    s->out = -1;
}
static void start(struct srd_decoder_inst *di)
{
    lesson_state *s = c_decoder_get_private(di);
    if (s) s->out = c_reg_out(di, SRD_OUTPUT_ANN, "i2c_lesson_c");
}
static void destroy(struct srd_decoder_inst *di)
{
    free(c_decoder_get_private(di));
    c_decoder_set_private(di, NULL);
}
static void decode(struct srd_decoder_inst *di)
{
    lesson_state *s = c_decoder_get_private(di);
    if (!s || s->out < 0) return;
    int active = 0, first = 1, count = 0;
    unsigned value = 0;
    uint64_t ss = 0;
    while (1) {
        if (c_wait(di, CW_H(0), CW_F(1), CW_OR, CW_H(0), CW_R(1),
                   CW_OR, CW_R(0), CW_END) != SRD_OK) return;
        uint64_t t = di_samplenum(di), matched = di_matched(di);
        unsigned sda = c_pin(di, 1);
        if (matched & 1) {
            c_put(di, t, t, s->out, 0, active ? "Repeated START" : "START");
            active = first = 1;
            count = value = 0;
        } else if (matched & 2) {
            if (active) c_put(di, t, t, s->out, 4, "STOP");
            active = 0;
            count = value = 0;
        } else if (active && (matched & 4)) {
            if (!count) ss = t;
            if (count < 8) {
                value = (value << 1) | sda;
                if (++count == 8) {
                    char text[16];
                    if (first) {
                        snprintf(text, sizeof(text), "0x%02X %c", value >> 1, value & 1 ? 'R' : 'W');
                        c_put(di, ss, t, s->out, 1, text);
                        first = 0;
                    } else {
                        snprintf(text, sizeof(text), "0x%02X", value);
                        c_put(di, ss, t, s->out, 2, text);
                    }
                }
            } else {
                c_put(di, t, t, s->out, 3, sda ? "NACK" : "ACK");
                count = value = 0;
            }
        }
    }
}
static struct srd_c_decoder def = {
    .id = "i2c_lesson_c", .name = "I2C lesson (C)", .longname = "I2C lesson (C)",
    .desc = "Educational protocol decoder", .license = "gplv2+",
    .channels = channels, .num_channels = 2,
    .inputs = inputs, .num_inputs = 1, .tags = tags, .num_tags = 1,
    .ann_labels = labels, .num_annotations = 5,
    .annotation_rows = rows, .num_annotation_rows = 5,
    
    .state_size = sizeof(lesson_state), .reset = reset, .start = start,
    .decode = decode, .destroy = destroy
};
SRD_C_DECODER_EXPORT struct srd_c_decoder *srd_c_decoder_entry(void)
{

    return &def;
}
SRD_C_DECODER_EXPORT int srd_c_decoder_api_version(void)
{
    return SRD_C_DECODER_API_VERSION;
}
