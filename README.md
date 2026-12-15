# KnowIQ? — Daily Cognitive-Skills Practice App

> *Small challenges. Visible progress.*

## Overview
KnowIQ? is a daily 1–3 minute cognitive-skills practice app for all ages (3 to 60+) covering 10 cognitive practice areas, an adaptive Elo engine targeting ~80% success, a forgiving streak system with freezes/pause/48h repair, a spaced-repetition Mistakes Notebook, Quo the brain mascot, a 9-trait Cartoon Avatar builder, and strict child-safety controls.

## Architecture
- `com.example.design`: Brand color tokens (`#5C11ED`, `#1E0B5C`, `#CEF818`, `#FAF9F5`, `#171725`), Light/Dark/High-Contrast themes, Nunito + Baloo 2 typography, and 7 age-adaptive token sets.
- `com.example.mascot`: `Quo` vector mascot with all 8 non-shaming expressions.
- `com.example.avatar`: Layered Canvas Avatar Renderer (9 traits + 12 starter presets) + Android Photo Picker integration.
- `com.example.engine`: Pure Kotlin deterministic `SeededRng`, `EloEngine`, `ItemValidators`, `Generators`, `SeedBankWritten`, `SeedBankKidsAndHindi`, `RevisionScheduler`, `SessionPlanner`, `AuthorityService`, and `ShareCardGenerator`.
- `com.example.data`: `LocalDataService` backed by Room + DataStore Preferences, plus `StringsI18n`.
- `com.example.ui`: Onboarding, Home (Brain Path / Star Garden), Session (10 question types + 5 feedback modes), Practice (Mistakes Notebook), Growth (10-area Radar + uncertainty trends), Friends (13+ only), Me + Parent Gate, and hidden Developer Lab (tap version 5× in Me).
