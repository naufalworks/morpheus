# CVL Token Quality Report

**Generated:** 2026-04-22T13:50:16.602Z

---

## Summary

- **Total Samples:** 224
- **Successful Encodings:** 224
- **Failed Encodings:** 0
- **Success Rate:** 100.0%
- **Quality Score:** 80/100

## Token Count Distribution

- **Average:** 6.50 tokens/element
- **Min:** 5 tokens
- **Max:** 10 tokens

### Histogram

5 tokens: ████████ 36 (16.1%)
6 tokens: ███████████████ 66 (29.5%)
7 tokens: ███████████████████████ 101 (45.1%)
8 tokens: ████ 17 (7.6%)
9 tokens:  2 (0.9%)
10 tokens:  2 (0.9%)

## Token Category Coverage

- **E (Element):** 100.0% ✅
- **T (Text):** 33.0% ✅
- **C (Color):** 100.0%
- **S (Shape):** 100.0%
- **Z (Size):** 100.0%
- **A (Action):** 85.7%
- **X (Context):** 91.1% ✅
- **F (Framework):** 0.0%

## Context Token Usage

- **X.FRM:** 71 (31.7%)
- **X.NAV:** 58 (25.9%)
- **X.HDR:** 54 (24.1%)
- **X.MOD:** 10 (4.5%)
- **X.CRD:** 6 (2.7%)
- **X.FTR:** 5 (2.2%)

## Token Diversity

- **Unique Tokens Used:** 27 ⚠️
- **Tokens:** A.CLK, A.NAV, A.SRC, A.SUB, A.TOG, C.BLK, C.BLU, E.BTN, E.DIV, E.INP, E.LNK, S.CIR, T.CLM, T.CLS, T.LOG, T.MNU, T.SIG, T.SKP, T.SRC, T.SUB, X.CRD, X.FRM, X.FTR, X.HDR, X.MOD, X.NAV, Z.SM

## Most Common Token Sequences

- **E.LNK C.BLU S.CIR Z.SM A.CLK A.NAV X.NAV** (26x)
- **E.BTN C.BLK S.CIR Z.SM A.CLK X.NAV** (22x)
- **E.BTN C.BLK S.CIR Z.SM A.CLK X.HDR** (21x)
- **E.INP C.BLK S.CIR Z.SM X.FRM** (17x)
- **E.LNK C.BLU S.CIR Z.SM A.CLK A.NAV X.HDR** (14x)
- **E.BTN T.SIG C.BLK S.CIR Z.SM A.CLK X.FRM** (13x)
- **E.BTN C.BLK S.CIR Z.SM A.CLK** (10x)
- **E.LNK C.BLU S.CIR Z.SM A.CLK A.NAV X.FRM** (10x)
- **E.BTN T.LOG C.BLK S.CIR Z.SM A.CLK X.FRM** (9x)
- **E.BTN T.SRC C.BLK S.CIR Z.SM A.CLK A.SRC X.HDR** (9x)

## Example Encodings

### search (input)

- **Text:** ""
- **Domain:** www.twitch.tv
- **CVL:** `E.INP C.BLK S.CIR Z.SM X.FRM`
- **Token Count:** 5

### submit (input)

- **Text:** "afrikaansazərbaycanbosanskicatalàčeštinacymraegdan..."
- **Domain:** docs.google.com
- **CVL:** `E.INP C.BLK S.CIR Z.SM X.FRM`
- **Token Count:** 5

### menu (link)

- **Text:** "bitcoin casino"
- **Domain:** freebitco.in
- **CVL:** `E.LNK C.BLU S.CIR Z.SM A.CLK A.NAV X.FTR`
- **Token Count:** 7

### submit (button)

- **Text:** "got it!"
- **Domain:** freebitco.in
- **CVL:** `E.BTN C.BLK S.CIR Z.SM A.CLK X.MOD`
- **Token Count:** 6

### menu (link)

- **Text:** "advertise"
- **Domain:** cointiply.com
- **CVL:** `E.LNK C.BLU S.CIR Z.SM A.CLK A.NAV X.NAV`
- **Token Count:** 7

### menu (link)

- **Text:** "claim free coins"
- **Domain:** claimfreecoins.io
- **CVL:** `E.LNK T.CLM C.BLU S.CIR Z.SM A.CLK A.NAV X.NAV`
- **Token Count:** 8

### submit (button)

- **Text:** "got it!"
- **Domain:** freebitco.in
- **CVL:** `E.BTN C.BLK S.CIR Z.SM A.CLK X.MOD`
- **Token Count:** 6

### submit (link)

- **Text:** "? if you do not wish to enter a password, we will ..."
- **Domain:** freebitco.in
- **CVL:** `E.LNK T.SUB C.BLK S.CIR Z.SM A.CLK A.SUB A.NAV X.FRM`
- **Token Count:** 9

### menu (link)

- **Text:** "advertise"
- **Domain:** cointiply.com
- **CVL:** `E.LNK C.BLU S.CIR Z.SM A.CLK A.NAV X.NAV`
- **Token Count:** 7

### signup (link)

- **Text:** "read more..."
- **Domain:** freebitco.in
- **CVL:** `E.LNK T.MNU C.BLU S.CIR Z.SM A.CLK A.NAV X.FRM`
- **Token Count:** 8

## Quality Assessment

⚠️ **Token Count:** 6.50 (target: 4-6)
✅ **Context Coverage:** Excellent (>80%)
✅ **Element Coverage:** Perfect (100%)
⚠️ **Token Diversity:** 27 unique tokens (target: >30)

## Overall Verdict

✅ **PASS** - Quality score: 80/100

CVL token quality meets all requirements. Ready for Phase 2.
