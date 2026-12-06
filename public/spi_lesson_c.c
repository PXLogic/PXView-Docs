#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

typedef struct { int out; } lesson_state;
static struct srd_channel channels[] = {
    {"clk", "CLK", "CLK", 0, SRD_CHANNEL_SCLK, NULL},
    {"mosi", "MOSI", "MOSI", 1, SRD_CHANNEL_SDATA, NULL},
    {"cs", "CS", "CS", 2, SRD_CHANNEL_SDATA, NULL}
};
static const char *inputs[] = {"logic", NULL};
static const char *tags[] = {"Util", NULL};
static const char *labels[][3] = {
    {"", "data", "Data"},
    {"", "error", "Error"}
};
static const int row_0[] = {0};
static const int row_1[] = {1};
static const struct srd_c_ann_row rows[] = {
    {"data", "Data", row_0, 1},
    {"error", "Error", row_1, 1}
};
static struct srd_decoder_option options[] = {
    {"cpol", NULL, "Clock polarity", NULL, NULL},
    {"cpha", NULL, "Clock phase", NULL, NULL},
    {"bitorder", NULL, "Bit order", NULL, NULL},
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
    if (s) s->out = c_reg_out(di, SRD_OUTPUT_ANN, "spi_lesson_c");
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
    int rising = c_opt_int(di, "cpol", 0) == c_opt_int(di, "cpha", 0);
    int msb = strcmp(c_opt_str(di, "bitorder", "msb"), "msb") == 0;
    if (c_wait(di, CW_SKIP(0), CW_END) != SRD_OK) return;
    int active = c_pin(di, 2) == 0, count = 0;
    unsigned value = 0;
    uint64_t ss = 0;
    while (1) {
        int ret = rising ?
            c_wait(di, CW_E(2), CW_OR, CW_R(0), CW_L(2), CW_END) :
            c_wait(di, CW_E(2), CW_OR, CW_F(0), CW_L(2), CW_END);
        if (ret != SRD_OK) return;
        if (di_matched(di) & 1) {
            if (c_pin(di, 2)) {
                if (count) c_put(di, ss, di_samplenum(di), s->out, 1, "Partial byte");
                active = 0;
            } else active = 1;
            count = value = 0;
            continue;
        }
        if (!active) continue;
        if (!count) ss = di_samplenum(di);
        unsigned bit = c_pin(di, 1);
        if (msb) value = (value << 1) | bit;
        else value |= bit << count;
        if (++count == 8) {
            char text[16];
            snprintf(text, sizeof(text), "0x%02X", value);
            c_put(di, ss, di_samplenum(di), s->out, 0, text);
            count = value = 0;
        }
    }
}
static struct srd_c_decoder def = {
    .id = "spi_lesson_c", .name = "SPI lesson (C)", .longname = "SPI lesson (C)",
    .desc = "Educational protocol decoder", .license = "gplv2+",
    .channels = channels, .num_channels = 3,
    .inputs = inputs, .num_inputs = 1, .tags = tags, .num_tags = 1,
    .ann_labels = labels, .num_annotations = 2,
    .annotation_rows = rows, .num_annotation_rows = 2,
    .options = options, .num_options = 3,
    .state_size = sizeof(lesson_state), .reset = reset, .start = start,
    .decode = decode, .destroy = destroy
};
SRD_C_DECODER_EXPORT struct srd_c_decoder *srd_c_decoder_entry(void)
{
    if (!options[0].def) {
        options[0].def = g_variant_new_int64(0);
        options[1].def = g_variant_new_int64(0);
        options[2].def = g_variant_new_string("msb");
    }
    return &def;
}
SRD_C_DECODER_EXPORT int srd_c_decoder_api_version(void)
{
    return SRD_C_DECODER_API_VERSION;
}
