-- Update existing FAQs to match latest GymGo v1.0.1 features and UI labels
UPDATE public.faqs
SET
  question = 'How does the Smart Overload Engine work?',
  answer = 'During every workout session, GymGo analyzes your logged sets, completed reps, load in kilograms, and training history to recommend precise weight or rep progressions, smart rest intervals, and optimal splits for your next session.'
WHERE id = 'cc600859-65b4-4cc8-b0fc-06fc1ed26870';

UPDATE public.faqs
SET
  question = 'How do Nutrition Logging and the Food Database work?',
  answer = 'Tap the plus icon on the Home Energy card or open the Track tab to search 566+ verified foods (EN/SR), use 1-tap Recent Quick-Add, or log any dish with the Custom Meal Smart Estimator. Calories, macros, and water intake update your adaptive daily target automatically.'
WHERE id = '36e72e2e-5d5a-4b57-967b-032efd68a6c5';

UPDATE public.faqs
SET
  question = 'How do I sync steps and calories with Health Connect?',
  answer = 'Open the Profile tab and tap Connect Health Connect. Once permissions are granted, GymGo syncs your daily steps, active calories burned, and distance automatically, with quick Sync, Manage, and Unlink controls right on your profile.'
WHERE id = 'd53cbf04-0255-4fdf-9e39-ada91a7a720e';

UPDATE public.faqs
SET
  question = 'How do Trainer Courses and video programs work?',
  answer = 'Starter courses are available immediately for free, while specialized multi-week video programs from certified coaches can be unlocked individually or accessed with GymGo Elite Premium.'
WHERE id = '99323bc1-3a3d-4cda-8dc8-92563781c9b5';

UPDATE public.faqs
SET
  question = 'How do I redeem a Promo Code?',
  answer = 'Enter your promo code on the Upgrade or Course Checkout screen and tap Apply. Valid codes unlock either a specific trainer program or full GymGo Elite Premium access immediately.'
WHERE id = '5ee79732-b6e9-46a7-8ca8-e2f04abd89c1';

UPDATE public.faqs
SET
  question = 'What is included in GymGo Elite Premium?',
  answer = 'GymGo Elite starts with a 7-day free trial and unlocks an ad-free experience, Smart AI workout recommendations, all premium video courses, 96-hour muscle recovery maps, 6-week volume and 1RM analytics, and priority coaching support.'
WHERE id = '35e58ea2-c3e1-413b-a431-0ce2a49ca723';

UPDATE public.faqs
SET
  question = 'Can I build custom workouts and add my own exercises?',
  answer = 'Yes. Start from any curated workout template or create a custom routine, add your own exercises, use automatic rest timer alerts, and resume in-progress workouts anytime if you leave the app.'
WHERE id = '82bea205-909a-4f50-a251-24237fe4d738';

-- Add Smart Notifications & Soundtrack Hub FAQs (idempotent by question)
INSERT INTO public.faqs (category, question, answer, order_index, is_active)
SELECT
  'health',
  'How do Smart Notifications work?',
  'Smart Notifications adapt to your training rhythm and recovery. GymGo sends streak-protection reminders, alerts when fatigued muscles reach 85%+ recovery, and gentle water or calorie nudges only when you fall behind daily targets. You can customize or test them anytime in the Profile tab.',
  8,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.faqs WHERE question = 'How do Smart Notifications work?'
);

INSERT INTO public.faqs (category, question, answer, order_index, is_active)
SELECT
  'workouts',
  'How does the Soundtrack Hub work?',
  'Tap the music icon in the top bar to save your favorite Spotify, YouTube, or Apple Music training playlist or pick a curated workout station. One tap launches your playlist in your music app so it plays seamlessly in the background while you train.',
  9,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.faqs WHERE question = 'How does the Soundtrack Hub work?'
);

-- Keep Account Deletion cleanly at the bottom
UPDATE public.faqs
SET
  order_index = 10,
  question = 'How can I permanently delete my account and personal data?',
  answer = 'Go to the Profile tab, scroll to Account & Data, and tap Delete Account. Confirming permanently erases your profile, workout history, nutrition logs, and account credentials.'
WHERE id = '9498548b-f6a8-4747-ae95-2b0514d7597e';
