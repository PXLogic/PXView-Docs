#include "libsigrokdecode.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

typedef struct { int out; } lesson_state;
static struct srd_channel channels[] = {
    {"rx", "RX", "RX", 0, SRD_CHANNEL_SDATA, NULL}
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
    {"baudrate", NULL, "Baud rate", NULL, NULL},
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
    if (s) s->out = c_reg_out(di, SRD_OUTPUT_ANN, "uart_lesson_c");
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
    int64_t baud = c_opt_int(di, "baudrate", 100000);
    uint64_t rate = c_samplerate(di);
    if (baud <= 0 || !rate || (double)rate / baud < 4) return;
    double bit = (double)rate / baud;
    while (1) {
        if (c_wait(di, CW_F(0), CW_END) != SRD_OK) return;
        uint64_t ss = di_samplenum(di);
        if (c_wait(di, CW_SKIP((uint64_t)llround(bit / 2)), CW_END) != SRD_OK) return;
        if (c_pin(di, 0) != 0) continue;
        unsigned value = 0;
        for (int i = 0; i < 8; ++i) {
            uint64_t target = ss + (uint64_t)llround((1.5 + i) * bit);
            if (c_wait(di, CW_SKIP(target - di_samplenum(di)), CW_END) != SRD_OK) return;
            value |= (unsigned)c_pin(di, 0) << i;
        }
        uint64_t target = ss + (uint64_t)llround(9.5 * bit);
        if (c_wait(di, CW_SKIP(target - di_samplenum(di)), CW_END) != SRD_OK) return;
        char text[16];
        snprintf(text, sizeof(text), "0x%02X", value);
        int stop = c_pin(di, 0);
        c_put(di, ss, di_samplenum(di), s->out, stop ? 0 : 1,
              stop ? text : "Invalid stop bit");
    }
}
static struct srd_c_decoder def = {
    .id = "uart_lesson_c", .name = "UART lesson (C)", .longname = "UART lesson (C)",
    .desc = "Educational protocol decoder", .license = "gplv2+",
    .channels = channels, .num_channels = 1,
    .inputs = inputs, .num_inputs = 1, .tags = tags, .num_tags = 1,
    .ann_labels = labels, .num_annotations = 2,
    .annotation_rows = rows, .num_annotation_rows = 2,
    .options = options, .num_options = 1,
    .state_size = sizeof(lesson_state), .reset = reset, .start = start,
    .decode = decode, .destroy = destroy
};
SRD_C_DECODER_EXPORT struct srd_c_decoder *srd_c_decoder_entry(void)
{
    if (!options[0].def) options[0].def = g_variant_new_int64(100000);
    return &def;
}
SRD_C_DECODER_EXPORT int srd_c_decoder_api_version(void)
{
    return SRD_C_DECODER_API_VERSION;
}
