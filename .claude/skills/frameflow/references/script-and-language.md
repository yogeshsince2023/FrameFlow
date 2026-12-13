# Script and language

Write the script yourself from `facts.md` and the brief. The user's script, if any, is raw material: keep their facts and any line marked "exact", rewrite the rest for the platform.

## Length budget

Speech runs about 2.3 to 2.6 words per second including pauses. Write to the budget, then measure the real voice and trim words. Never speed the voice up more than 5% to fit.

| Video | Spoken words | Shots (typical) |
|---|---|---|
| 15 s | 30 to 38 | 5 to 7 |
| 30 s | 65 to 75 | 8 to 12 |
| 45 s | 100 to 110 | 12 to 16 |
| 60 s | 135 to 150 | 15 to 22 |
| 90 s to 3 min | 200 to 420 | 25 to 50, in chapters |

## Shape

| Part | Share | Job |
|---|---|---|
| Hook | first 1.5 to 3 s | One surprising, specific line that makes the right viewer stay |
| Problem | 10 to 15% | The pain in the viewer's own words |
| Product | 15% | What it is, in one plain sentence, with the real screen |
| Proof | 45 to 55% | 2 to 4 moments that each show the product doing the thing, with a real number or result |
| Action | last 10 to 15% | One clear next step, said and shown |

A company-intro film swaps Problem and Product for Who we are and What we have built. A single-feature clip drops straight from the hook into the proof.

## Hooks that work (pick the one the facts support)

- **The pain, named:** "Customers message you on WhatsApp. Your team can't find the chat."
- **The number:** a real figure from the facts, as the first thing on screen.
- **Before and after:** two seconds of mess, then one clean screen.
- **The question:** only if the answer is the video.
- **The result first:** show the finished thing, then how.

Never: "Hi, today I will show you", a logo animation, a long greeting, an unverifiable superlative ("number one", "best") or a claim the facts do not back.

## Polish pass (always, even when the user brings a finished script)

Save the original verbatim in original.txt before writing anything. Always produce an edited draft in script.md in the current assistant. Preserve names, numbers, qualifiers, quotes, the author's tone and locked lines. If the whole script is locked, rewrite only the shot directions and pacing. Never put paraphrases in a speaker's mouth as direct quotes.
- Identify the viewer, one takeaway and the evidence for each factual line. Fiction and personal greetings can use an imaginative premise.
- Draft three distinct openings, test each against the next shot, then choose one. Read for breath, cut filler and make the ending pay off the opening. Give a short edit summary and flag unsupported claims. Align the final scene captions and TTS with the approved draft.
- **Hook = a real-world or odd moment, not a slogan.** Good: a scene viewers know ("you scanned a QR at the chai stall and your money vanished"), a surprising true detail, a small funny exaggeration of a real pain, a question whose answer is the video. Pick the hook that a stranger would not scroll past in 2 seconds, and show it on screen in the first 1.5 s.
- **Funny and strange is allowed, false is not.** Humour comes from the situation, never from an invented number, customer, quote, or a claim the facts do not back. Every real-world reference must be something you can name a source for or that is plainly everyday life. No jokes at a person's, religion's or community's expense.
- **Retention:** a small question or promise every 10 to 15 s ("par asli kahani aage hai"), one surprise or payoff in the middle, the answer to the hook near the end. Cut any line with nothing to show.
- Keep the user's exact lines and facts; mark what changed and why in `script.md` (a short "Changes" list). The user reads it at the storyboard gate.
- Run the polished script through the language rules below (Hinglish `tts` in Devanagari, brand names exact) and read each line aloud in your head.

## Lines

- Short sentences. One idea per line. Spoken, not written.
- Name the benefit before the feature: "Reply faster" before "shared inbox".
- Concrete beats clever. Use the product's own feature names exactly as the site spells them.
- Every line maps to a shot. A line with nothing to show is a line to cut.
- Read each line aloud in your head. If you stumble, rewrite.

## Languages

Ask which language the voice speaks and which language the on-screen text uses. They can differ.

| Language | Voice text | On-screen text |
|---|---|---|
| English | Normal | Normal |
| Hindi | Devanagari | Devanagari, font Noto Sans Devanagari (bundled in `assets/fonts/`) |
| Hinglish | Devanagari for Hindi words, Latin for English words, mixed in one line ("आपके customers अब एक ही inbox में") | Roman Hinglish by default ("Customers ab ek hi inbox mein"), because most viewers read it faster. Offer Devanagari if the audience prefers it. |
| Other | Native script | A font that covers it; check the glyphs in a still |

Rules for Hindi and Hinglish:

1. Write the way people speak: "ek hi jagah", not formal "ekikrit sthal". Keep product and tech words in English ("inbox", "campaign", "automation") because that is how the audience says them.
2. Keep two versions of each line in `lines.json`: `text` is what appears as caption, `tts` is what the voice reads. The `tts` field can use Devanagari or a phonetic respelling to fix pronunciation, without changing the caption.
3. Brand names the voice mispronounces get a phonetic `tts` spelling. Listen and fix. Do not skip the listening step.
4. Numbers: say them as people say them ("पचास हज़ार", "fifty thousand"), and show the digits on screen.
5. After generating voice, tell the user to listen to it once, because only a native speaker can judge naturalness. Offer a one-line re-record or re-voice.
6. Hindi captions: check a still for broken conjuncts and clipped matras (the marks above and below the letters). Give the line more height than Latin text needs.

## Output: `script.md`

One file per language, in this form, so the storyboard and the voice step can read it:

```
# <Video name> · <language> · <length>
Hook angle: ...   Goal: ...   CTA: ...

| # | Voice line (what is spoken) | Caption text | Fact source |
|---|---|---|---|
| 1 | ... | ... | facts.md line 4 |
```

Total words: N (budget M). Anything in the script that is not in `facts.md` is marked **needs user**.
