/** The markup of the panel. Every id starts with "automatio-", see part() in widget.js. */
(function (root) {
  "use strict";

  root.AutomatioView = `
<div class="automatio-panel">
  <form id="automatio-form">
    <label for="automatio-question">What do you want to find out?</label>
    <textarea id="automatio-question" rows="4" placeholder="What does this company do, and how big is it?" aria-describedby="automatio-missing"></textarea>
    <p id="automatio-missing" class="automatio-error" role="alert" hidden>Write a question first.</p>
    <div class="automatio-tick">
      <input type="checkbox" id="automatio-include" checked aria-describedby="automatio-include-hint">
      <label for="automatio-include">Include this card</label>
      <p id="automatio-include-hint" class="automatio-hint">Its name, its text fields and its company go to Automatio. Phone numbers and email addresses do not.</p>
    </div>
    <p id="automatio-no-ticket" class="automatio-error" role="alert" hidden>The card could not be read. Try again, or untick "Include this card".</p>
    <button type="submit" id="automatio-ask">Ask Automatio</button>
  </form>

  <section id="automatio-working" role="status" hidden>
    <span class="automatio-spinner" aria-hidden="true"></span>
    <span id="automatio-working-text"></span>
    <span id="automatio-elapsed" class="automatio-hint" aria-hidden="true"></span>
    <p class="automatio-hint">It can take a few minutes. You can go on working.</p>
    <button type="button" id="automatio-stop" class="automatio-link">Stop waiting</button>
  </section>

  <section id="automatio-problem" role="alert" hidden>
    <p id="automatio-problem-text" class="automatio-error"></p>
    <p id="automatio-problem-action"></p>
    <p><a id="automatio-problem-link" target="_blank" rel="noopener noreferrer">Open Automatio</a></p>
    <button type="button" id="automatio-again">Try again</button>
  </section>

  <section id="automatio-answer" aria-live="polite" hidden>
    <h2>Answer</h2>
    <div id="automatio-answer-text" tabindex="0"></div>
    <p id="automatio-answer-check" class="automatio-hint">Written by an AI agent. Check it before you use it.</p>
    <div id="automatio-answer-tools">
      <button type="button" id="automatio-copy">Copy</button>
      <button type="button" id="automatio-note">Add as a note</button>
    </div>
    <p id="automatio-done" role="status"></p>
    <p id="automatio-credits" class="automatio-hint"></p>
  </section>

  <p id="automatio-left" class="automatio-hint" hidden>The task goes on at Automatio. You can read its answer here later.</p>
  <p id="automatio-unsure" class="automatio-hint" hidden>The connection was lost after the last question on this card. Its task may have started. Look in Automatio before you ask the same again.</p>
  <button type="button" id="automatio-last" class="automatio-link" hidden>Show the last task on this card</button>
</div>`;
})(root);
