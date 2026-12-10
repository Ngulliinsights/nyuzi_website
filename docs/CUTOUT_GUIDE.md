# Cutout guide: image shapes from tailoring

Every cutout is a tailoring object that says something about the image inside it. If a shape cannot say something, use a plain rectangle. Cutouts are the exception that gives the page its character; they are not a default frame.

## The set (in `css/cutouts.css`)
| Class | Shape | Use for | Meaning |
|---|---|---|---|
| `cut-bodice` | Bodice pattern piece: scooped neckline, armholes, notches, grainline arrow | The one lead image on a page | Planning, design, the start of a garment |
| `cut-spool` | Thread spool seen from the side | Training, skills, process | The thread joining skill to market (it is in the logo) |
| `cut-button` | Four-hole button with rim groove | Finishing, business detail, a single close-up | The small detail that closes a garment |
| `cut-patch` | Pinked patch (zigzag on all four sides) | Upcycling, repair, reworked cloth | New life for old cloth |
| `cut-tape` | Tape-measure end, chamfered tip with hanging hole | Wide banner crops (about 3:1) | Measurement, standards |
| `cut-needle` | Tall needle with eye | A single portrait (about 1:2.6) | One person, one thread |

Add one: `<figure class="cut cut-spool"><img src="..." alt="..."><figcaption class="cap">Credit or label</figcaption></figure>`

## Rules
1. **One symbol per image, at most one or two cutouts in view.** Repeating shapes make a template. Vary the shape between neighbours.
2. **The subject must survive the cut.** Keep faces and hands inside the safe area: the central 60% for bodice, button and patch; the barrel (middle 76% of width) for the spool; the middle band for the needle.
3. **Match the shape to the content, not the other way round.** Do not put a training scene in a button. If nothing fits, use a rectangle.
4. **Stitching is the edge treatment.** Cutouts carry a dashed white inset stitch line. Do not add shadows, glows, borders or rounded corners on top.
5. **Real photographs only once they exist.** Until then keep the "Illustration" caption. When photographs replace the illustrations, delete the caption and update the footer line.
6. **Alt text describes the image, not the shape.** The shape is decoration.
7. **Do not use scissors, sewing-machine or hanger outlines as masks.** Literal tool silhouettes read as clip art and cut the subject badly.

## Briefing photographers (imminent photography)
- Shoot each subject twice: wide for the bodice, button and patch (subject centred, air on all sides), and tall for the needle.
- Keep faces and hands out of the outer 20% of the frame. Keep the horizon level; masks do not rotate.
- Light with window light and avoid heavy vignetting; the stitch line is white and needs a mid-tone edge to read.
- Provide originals at 2400px on the long edge, plus a 900px WebP for each. Name files by subject, not shape (`cutting-denim.webp`), so a shape can change later.
- Get written consent for every identifiable person before an image is published.

## Adding a new shape
1. Draw it in a 100 x 100 box (it stretches to the image's aspect ratio; keep that ratio close to the shape's natural one).
2. Add `--m` (mask) and `--o` (dashed outline) variables and an aspect ratio in `css/cutouts.css`, copying a neighbour.
3. Record its meaning in the table above. If you cannot state the meaning in one phrase, do not add it.
