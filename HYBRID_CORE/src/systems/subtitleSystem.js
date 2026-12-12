// =====================================================
// SUBTITLE & TITLE SYSTEM
// Cue-driven typography drawn into the export canvas.
// Styles: title, kicker, caption, quote.
// Also applies a light cinematic color grade + vignette.
// =====================================================

const clamp01 = value => Math.min(1, Math.max(0, value));

const fadeAlpha = (time, at, until, fade = 0.5) =>
    Math.min(
        clamp01((time - at) / fade),
        clamp01((until - time) / fade)
    );

const wrap = (context, text, maxWidth) => {

    const words = text.split(' ');
    const lines = [];
    let line = '';

    for (const word of words) {

        const candidate = line ? `${line} ${word}` : word;

        if (context.measureText(candidate).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }

    if (line) lines.push(line);

    return lines;
};

// Manual letter spacing so the style survives everywhere.
const spacedText = (context, text, x, y, spacing) => {

    const widths = [...text].map(char => context.measureText(char).width);
    const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (text.length - 1);

    let cursor = x - total / 2;

    [...text].forEach((char, index) => {
        context.fillText(char, cursor + widths[index] / 2, y);
        cursor += widths[index] + spacing;
    });
};

export function createSubtitleRenderer(cues) {

    const render = (context, width, height, time) => {

        context.save();

        // ---------- cinematic grade ----------

        context.globalCompositeOperation = 'soft-light';
        context.globalAlpha = 0.4;

        const grade = context.createLinearGradient(0, 0, 0, height);
        grade.addColorStop(0, '#1d2f55');
        grade.addColorStop(0.55, '#101820');
        grade.addColorStop(1, '#4a2c12');

        context.fillStyle = grade;
        context.fillRect(0, 0, width, height);

        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = 1;

        const vignette = context.createRadialGradient(
            width / 2, height * 0.46, height * 0.28,
            width / 2, height * 0.5, height * 0.9
        );
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(1, 'rgba(2, 5, 12, 0.5)');

        context.fillStyle = vignette;
        context.fillRect(0, 0, width, height);

        // ---------- cues ----------

        cues.forEach(cue => {

            if (time < cue.at || time > cue.until) return;

            const alpha = fadeAlpha(time, cue.at, cue.until, cue.fade ?? 0.5);

            if (alpha <= 0) return;

            context.globalAlpha = alpha;
            context.textAlign = 'center';
            context.textBaseline = 'alphabetic';

            const center = width / 2;

            if (cue.style === 'title') {

                context.fillStyle = '#f4e8ce';
                context.font = 'bold 62px Georgia';

                const lines = wrap(context, cue.text, width - 120);

                lines.forEach((line, index) => {
                    spacedText(context, line, center, height * 0.4 + index * 74, 6);
                });

                // Gold rule.
                context.strokeStyle = 'rgba(231, 193, 104, 0.85)';
                context.lineWidth = 2;
                context.beginPath();
                context.moveTo(center - 110, height * 0.4 + lines.length * 74 - 26);
                context.lineTo(center + 110, height * 0.4 + lines.length * 74 - 26);
                context.stroke();

            } else if (cue.style === 'kicker') {

                context.fillStyle = 'rgba(231, 193, 104, 0.92)';
                context.font = 'bold 20px Georgia';
                spacedText(context, cue.text.toUpperCase(), center, height * 0.47, 5);

            } else if (cue.style === 'quote') {

                context.fillStyle = '#f4e8ce';
                context.font = 'italic 42px Georgia';

                const lines = wrap(context, cue.text, width - 150);

                lines.forEach((line, index) => {
                    context.fillText(line, center, height * 0.44 + index * 54);
                });

                context.strokeStyle = 'rgba(231, 193, 104, 0.7)';
                context.lineWidth = 2;
                context.beginPath();
                context.moveTo(center - 60, height * 0.44 - 84);
                context.lineTo(center + 60, height * 0.44 - 84);
                context.stroke();

            } else {

                // Caption with a soft gradient scrim.
                context.font = 'italic 30px Georgia';

                const lines = wrap(context, cue.text, width - 150);
                const baseY = height - 120 - (lines.length - 1) * 38;

                const scrim = context.createLinearGradient(0, baseY - 90, 0, height);
                scrim.addColorStop(0, 'rgba(4, 7, 14, 0)');
                scrim.addColorStop(0.45, 'rgba(4, 7, 14, 0.55)');
                scrim.addColorStop(1, 'rgba(4, 7, 14, 0.75)');

                context.fillStyle = scrim;
                context.fillRect(0, baseY - 90, width, height - (baseY - 90));

                context.fillStyle = '#f2e6cd';

                lines.forEach((line, index) => {
                    context.fillText(line, center, baseY + index * 38);
                });

                context.strokeStyle = 'rgba(231, 193, 104, 0.55)';
                context.lineWidth = 1.5;
                context.beginPath();
                context.moveTo(center - 24, baseY - 44);
                context.lineTo(center + 24, baseY - 44);
                context.stroke();
            }
        });

        context.restore();
    };

    return render;
}
