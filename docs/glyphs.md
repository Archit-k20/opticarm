# Glyphs

Chappe indicators take eight positions, numbered 0 through 7 inclusive. The upper arm and lower arm together form a glyph:

```
encodeGlyph(upperPos, lowerPos) = upperPos * 8 + lowerPos   // 0..63
decodeUpper(code) = trunc(code / 8)
decodeLower(code) = code % 8
```

Worked example: `encodeGlyph(3, 5) = 29`, and 29 decodes back to 3 and 5.

A message stores the integer codes and `checksum64(codes) = (sum of codes) % 64`. For `[29, 8, 0]` the checksum is 37.

Stationnaires set arms with `POST /towers/:id/arms` or record a transmission with `POST /signals {towerId, upper, lower}`.
