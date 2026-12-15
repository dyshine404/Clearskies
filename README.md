# Roots Rising: African American Studies

An interactive learning app that covers African American history from the great kingdoms of West Africa to the present.

**What's inside**

- **8 narrated video lessons.** Each video is built in code with [Remotion](https://www.remotion.dev). It uses public-domain archival images from the Library of Congress, plus captions and a human-sounding narrator.
- **Free, open-source voices.** Narration and the "Listen to this reading" audio come from [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), an Apache-2.0 neural text-to-speech model. Two narrators alternate between lessons.
- **Learner profiles.** Each learner signs in to their own profile (nickname, avatar, age, optional 4-digit secret code) with separate XP, badges and progress. Profiles are stored in the browser on that device only.
- **Difficulty by age.** Explorer (ages 6–8): short simple readings, 3-question quizzes with 3 choices, 30-second pop quizzes. Trailblazer (9–12): clearer shorter readings, 5-question quizzes, 20 seconds. Scholar (13–18): full readings, 7-question quizzes with challenge questions, 15 seconds. A parent or teacher can change a learner's level on the Sources page. Level content lives in `content/levels.json`.
- **Readings, key terms, and sources** for every lesson.
- **Quizzes.** Each lesson has 5 multiple-choice questions with explanations. Answer order is shuffled on every attempt, and 4/5 passes.
- **Pop quizzes.** Surprise true/false questions with a timer. They can appear a few seconds after a video, reading or quiz, when a learner returns to the lesson list, or at a random moment every few minutes. Each moment only has a chance of setting one off, so learners can't predict them.
- **Rewards.** Earn XP, climb 8 levels (Seeker → Elder), keep a daily streak, collect 14 badges and 8 Era Seals, and print a graduation certificate.

## Accuracy

Every claim was written from reliable sources: the National Archives, Library of Congress, National Park Service, Smithsonian NMAAHC/NMAH, the U.S. Senate and House historians, Stanford's King Institute, SlaveVoyages.org, ASALH, NobelPrize.org, Pulitzer.org, and Britannica. Two independent fact-checking passes then verified each lesson claim by claim, and their corrections were applied. Estimates and debated points are labeled as such. The lessons also correct common myths (for example, Harriet Tubman made about 13 trips and guided about 70 people, not "19 trips and 300 people"). Each lesson lists its sources in the app.

## Project layout

```
content/lessons.json             all lesson text, video scripts, quizzes, pop quizzes, sources
content/image-credits.json       Library of Congress image credits and rights statements
content/narration-manifest.json  narration clip durations (generated)
scripts/                         TTS generation (Kokoro) for video narration and readings
video/                           Remotion project that renders the lesson videos
app/                             React + Vite web app (videos, audio and posters live in app/public)
```

## Use it online

The app is a static website, so there is nothing to install: open the link and start learning.

**Free website with GitHub Pages.** `.github/workflows/deploy-pages.yml` builds and publishes the app every time `main` changes. One-time setup: in the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**. The site then lives at `https://<owner>.github.io/<repo>/`. The same `app/dist` build can also be uploaded to any other static host (Netlify, Vercel, Cloudflare Pages).

## Family accounts (usernames and passwords)

With a free Supabase project connected (see [`supabase/README.md`](supabase/README.md)), a parent or teacher creates a family account with an email and password, then creates a username and password for each learner. Learners sign in on any device and their progress follows them; the parent sees everyone's progress from their own phone or computer. Without it, the app uses profiles saved on one device, described below.

## Parent / teacher view (device-only profiles)

Open **Parents & teachers** on the "Who's learning today?" screen (or the link in the footer). The first visit asks a grown-up to create a 4-digit parent code. The view shows, for each learner: time today, in the last 7 days and all time, a 14-day chart of minutes per day, lessons completed, quiz history with the questions that were missed, recent pop quizzes, and settings for the difficulty level and the learner's secret code.

Time counts only while the app is on screen and the learner is active (or a video or reading audio is playing); it stops after 2 idle minutes. Everything is stored in the browser on that device. Nothing is sent to a server, so a parent sees progress on the device the child uses.

## Run the app locally

```bash
cd app
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in app/dist, deployable to any static host
```

Progress is stored in the browser's localStorage.

## Regenerate the media (optional)

```bash
# 1. Voices: Kokoro-82M via kokoro-onnx
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile numpy
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd scripts
../.venv/bin/python generate_narration.py     --model ../kokoro-v1.0.onnx --voices ../voices-v1.0.bin
../.venv/bin/python generate_reading_audio.py --model ../kokoro-v1.0.onnx --voices ../voices-v1.0.bin

# 2. Videos (Remotion). Writes app/public/videos/<lesson>.mp4 and .jpg posters
cd ../video && npm install && npm run render
```

To edit a lesson, change `content/lessons.json`, then regenerate the narration and re-render that video with `npm run render -- <lesson-id>`.
