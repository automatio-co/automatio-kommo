# Card research by Automatio

A widget for the CRM Kommo. It adds a panel to the cards of leads, contacts and companies. Write a question, and [Automatio](https://automatio.ai) researches it on the web and answers in the card, with the address of every page it used. One click keeps the answer as a note.

![The panel in a lead card](docs/answer.png)

## Set up

1. Make an account at [automatio.ai](https://automatio.ai). It starts with 1,000 free credits, no card needed. Paid plans start at $18 a month.
2. Make an API key under [Integrations, API keys](https://automatio.ai/integrations?tab=api-keys). Tick "Agent runs", limit the key to "Web & SEO" and "Browser", and give it a spend budget.
3. Install the widget in Kommo under Settings, Integration marketplace. Paste the key and press Save. The widget checks the key and says so if it is not accepted.

The key is a setting of the workspace: everybody who works in it asks with this key, and a person with some technical knowledge can read it there. That is why the key should have a spend budget and only the permissions above.

## Use

Open a lead, a contact or a company. In the column on the right, open Automatio, write a question and press "Ask Automatio". A longer question takes a few minutes. You can go on working: "Show the last task on this card" brings the answer back later.

## What leaves Kommo

- Your question.
- When "Include this card" is ticked: the name of the card, its text fields, and the name and text fields of its company. The fields Phone, Email and Messenger are left out.

It goes to `https://automatio.ai` and nowhere else. The widget keeps the number and the time of the last task of each card in your browser for seven days, never a text. [Privacy policy](https://automatio.ai/privacy) of Automatio OÜ.

The answer is shown as plain text. A note is saved with your own rights in Kommo and under your name.

## Build and test

```
npm install
npm test
```

`npm test` builds `dist/widget.zip` first. The script is not minified. The parts are in `src/`, and `tools/build.mjs` puts them into one `script.js`, as Kommo expects it.

## Turn off

Uninstall the widget in the same window. Kommo keeps the settings of a widget you uninstall, so delete the key in Automatio too, or set another one. Notes you have saved stay.

## Help

support@automatio.ai or an issue in this repository. MIT licence.
