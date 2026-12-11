# Prospective test of video-assisted fingering

Use Chopin's Nocturne and previously scored recordings for development. The entire Nocturne has already been scored. Treat every result on it as development, including any new prompt. Do not tune on prospective outcomes.

Collect new recordings by existing dataset order, file availability and the availability of a usable same-performance reference. Record eligibility, exclusions, player, work, source, tuning, duration and the relationship of the reference to the actual performance. Remove visible tablature before inference. A performance from the same person as a development recording provides a new-recording check only. Report previously unseen players separately.

Freeze the GAPS notes and baseline string/fret exports. Give Decisions 1 silent, unmarked video around each attack and the target time. The first question estimates the fretting hand's location independently of pitch and candidate answers. Fret zero remains playable at any hand position. Demand a playable output that keeps every baseline pitch, onset and duration. No person supplies a fret ruler or per-note correction.

Select one primary rule using development evidence. Before scoring new recordings, save its settings, the recording list, the predictions and their SHA-256 hashes. Score all eligible test recordings together. Compare three tab exports on the same notes: the production GAPS baseline, the selected rule with the correct video, and the same rule with the visual input withheld. As an additional diagnostic, swap the visual evidence in time within each recording and measure the outcome.

Pair equal-pitch notes one to one within 60 milliseconds, maximizing pair count and then minimizing timing error. For every recording report how many exported fingerings match, how many changes fix or spoil a match, answers available, and retained open strings. Distinguish published arrangements from performance-specific labels. Include actual model charges and elapsed processing time.

Count a descriptive verification only if the locked rule gains more matches than it loses against both controls on the prospective batch, with gains on more than one recording. Report loss-making recordings and the uncertainty across independent performers. A result on one instrument, player or family of recordings is specific to that setting. Any failed batch can become development material only if the next confirmation uses fresh recordings, with every attempt disclosed.

## First locked rule

Use the distribution over three-fret regions from the blind video prompt at the attack. For a stopped fret, compute its expected distance to the region, with distance capped at eight frets and measured relative to the physical nut. An open string's cost is 1.5. Always keep a GAPS open string. For a stopped note, an alternative must improve the expected cost by more than 1.5. Keep a full chord playable, maintain sustained notes, and resolve incompatible moves by strongest visual advantage. A top answer of unclear keeps GAPS.

Chose this rule on the full Nocturne and seven previously evaluated ten-second excerpts, using the number of improving recordings minus regressing recordings, then mean per-recording gain. The retained rule gained 20 exact matches across development. New test sources are four MagCIL exercises (h01–h04) and six performances from the official GAPS test split (g01–g06), subject only to source and reference validation. Report the two collections independently. Optional additional fresh performers will be reported as a separate replication.

## Replications

Repeat the locked position rule and the frozen phrase rule on six other performances from the official GAPS test split. These six performers are new to the visual development set. Also test one clip per eligible no-capo work among the GuiFiR manual test annotations: take the first numeric excerpt for each work. This yields eight works. Crop out the printed score, preserve the source audio, keep the original GAPS attacks, and report the eight as a separate performance-labeled sample. The initial GuiFiR crop audit found that two crops clipped the hand. All eight were recropped using the full performance panel before outcome scoring; the charges for both passes count.

For a longer test, use the same six GAPS replication performances. On each, start eight seconds after the previously scored excerpt and take the next 60 seconds (to the end if shorter). Retain every recording regardless of its earlier result and apply both frozen rules. These are fresh passages from six known test performers. Their results are paired with the shorter excerpts when estimating uncertainty across performers.

## Last independent confirmation

After the first two groups, the separate human-annotated clips, and the longer GAPS passages had been collected, lock a third rule. Start with the baseline and accept a whole-chord change in chronological order only if both previous methods independently recommend exactly the same new grip and it preserves the durations of ringing strings. This reuses the same Gemini response. A wrong-time control supplies the identical shifted evidence to both methods. The first 30 excerpts are development or transfer diagnostics for this third rule.

Use six further fresh GAPS players from the independent reserve. Verify the tuple of score, MIDI and source video and enforce the same repeat-aware score join. For every piece take 60 seconds starting 20 seconds after the integer second containing the first video syncpoint, clipped to the available recording. Report findings on the entire preselected cohort, including ungradable excerpts, and the contribution of each player. Freeze outputs of all three methods before joining to the new reference.
