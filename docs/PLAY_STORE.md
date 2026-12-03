# Play Store readiness checklist

## Links to enter in Play Console
- Privacy policy: https://sohel-mohiddin-learn-islam.github.io/learn-islam-app/privacy.html
- Account deletion URL: https://sohel-mohiddin-learn-islam.github.io/learn-islam-app/delete-account.html
- Package: com.sohel.learnislam

## Data safety answers
| Data | Collected | Shared | Purpose |
|---|---|---|---|
| Name, email, photo | Yes | No | Account |
| User content (posts, messages, photos, audio) | Yes | No | App function |
| Approximate/precise location | Yes (only while using prayer times, Qibla, Nearby) | No | App function |
| Purchase info (payment id) | Yes | Shared with Razorpay | Payments |
| Crash logs, diagnostics | Yes | No | Analytics / fixes |
- Data encrypted in transit: Yes. Users can request deletion: Yes (link above).

## Content rating
- Select: user-generated content = Yes (reports and blocking exist). No violence, gambling or sexual content.
- Target audience: 13+ (Kids mode is a section, not the app target). If you choose "includes children", Play Families policy applies and chat/ads need review.

## Permissions to justify
- Location (prayer times, Qibla, Nearby), Notifications (prayer, reminders), Microphone and Camera (calls, voice notes, reels), Exact alarms (azan).

## Payments policy
- Tips to creators, charity donations and ad payments go through Razorpay outside Google Play Billing. Play may require Play Billing for digital goods. Donations to registered charities and person-to-person tips are usually allowed; confirm and declare in the App content form.
- Charity needs a registered entity and Razorpay category approval.

## Before submitting
1. Build a signed AAB (needs a release keystore; the current CI builds a debug-signed APK).
2. Add screenshots (phone), feature graphic 1024x500, 512px icon, short and full description.
3. Fill App content: ads (Yes if ads shown), news, government, health = No.
4. Run a closed test (12 testers for 14 days on new personal accounts).
