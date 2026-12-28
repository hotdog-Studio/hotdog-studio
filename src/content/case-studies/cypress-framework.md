---
title: Reel Raffle's Cypress framework
summary: How I test Reel Raffle with Cypress, what I changed to make the suites quicker and steadier, and what is still wrong with them.
source: private
liveUrl: https://reelraffle.org
stack: [Cypress, TypeScript, Testcontainers, Docker, Jenkins]
role: Sole developer
period: Since June 2025
order: 1
cover: ./cypress-framework/cover.png
---

[Reel Raffle](https://reelraffle.org) is my web app for film clubs, built with Next.js. Its repository is private, so this page describes its browser tests instead of linking to them: what they cover, how they are put together, what I changed as they grew, and what is still wrong. Every figure here is from the repository as it stood on 10 November 2026.

## What it tests

The Cypress code is two suites. Component tests mount one widget in a real browser, with no back end. End-to-end tests drive the built Docker image through its pages.

On that date the pipeline ran 79 component spec files and 62 end-to-end ones. Between them they hold about 1,090 tests, 20 of them skipped. The end-to-end tests run in three lanes: the main one, the rich text editor's, and one against a second copy of the app that insists on a verified email address.

## How it is put together

A spec calls a page object. A page object is a file of functions, one file for each part of the app: 22 files and about 350 functions. What the rich text editor needs goes through custom commands. Data is set up and read back through tasks on the Node side, which one long-lived worker process answers.

```ts
it('REQ-LG-02: has a login form', () => {
  cy.visit(Page.path);
  Page.form()
    .should('exist')
    .within(() => {
      Page.email.input().should('exist');
      Page.password.input().should('exist');
      Page.submit().contains('Log in').should('exist');
    });
  Page.links.passwordReset().should('exist');
});
```

Almost every end-to-end test's title starts with a requirement id, and a requirements file lists them all. The title is the requirement.

Each run builds its own world. Testcontainers starts PostgreSQL, Redis, a mail catcher, nginx and two copies of the app's image on a private network. It waits until both copies answer through nginx, and removes everything afterwards. So the tests run against the image that ships. A test checks more than the page: it reads the saved row back, and where the app sends an email it fetches that email from the mail catcher.

## What I changed, and why

The suites began in June 2025 as one scaffold file. The first real specs and page objects came that August. Most of what follows happened between May and November 2026, and each change answers a fault I could name.

### A red run fails the build

In September 2025 the results started reaching Jenkins as JUnit reports. To get a report out of a failing run, I let the pipeline carry on when Cypress failed, so a red suite did not stop a build. That lasted nearly eight months. Since May 2026 a failing test fails the build. In the autumn of 2026 I added the other half: a build is promoted to the production branch only after every lane and the quality gate have passed.

### A stack that builds itself

Until May 2026 the tests ran against a Docker Compose environment that Jenkins had to wipe, start and poll before Cypress could begin. Testcontainers replaced it. One script now starts the stack, runs the lanes and removes the stack again, whatever happened in between. The container definitions are shared with the integration tests, so the two cannot drift apart on a database version or a migration.

In August 2026 I changed what "ready" means. The stack used to count as ready when the app answered on its own port. On a slow build machine the proxy in front of it was not ready yet, and the first test got a 502. The script now polls both of the addresses the browser will use, through the proxy. The time it allows for start-up is a ceiling on that wait and not a sleep.

### A lane for each kind of test

The rich text editor's specs are the slowest block in the run. In June 2026 they moved into a Cypress process of their own, which gave them their own report and stopped a fault in the editor from muddying the result of everything else. The third lane holds the specs that only make sense when the app requires a verified email address, and it runs against a second copy of the app that is set up that way.

### Requirement ids

In June 2026 the end-to-end tests got requirement ids, such as `REQ-LG-02`, and a catalogue lists them by area. I did not write the requirements as a separate document that the tests then claim to cover. The text of a requirement is the title of its test, so the two cannot disagree. Numbering the tests also turned up six selectors that nothing asserted on, and each got a test.

### Component tests

In the same month I added component tests, and there were 62 spec files of them by the end of it. They mount a widget in a real browser with the real CSS, which catches focus, hover and editable-text behaviour that the simulated page in the unit tests cannot see. Server actions are replaced by doubles. Their coverage is measured and merged with the unit tests' coverage, so a widget that moved out of the unit tests is still counted.

### Test data without the wait

At the end of June 2026 the tests began to set up their data through the Node side: a spec asks for a row to be made, or for one to be read back. At first each request started a new process. With about 15 requests in a spec file, the first test in every file took about 90 seconds. One long-lived worker for the whole run, which started in two or three seconds, removed that wait.

By September 2026 the worker had become slow to start. After a timeout I could not explain, I added timing to it and found a start-up of 56 seconds against a limit of 60. It was being compiled file by file as it started. It is now bundled once when the configuration loads, and starts in one or two seconds.

### Waiting for a state, not for a time

The editor's tests were full of fixed sleeps. A sleep is a guess at how long something takes, and a test pays for the whole of it on every run. In July 2026 I made the editor show the states the tests were guessing at, such as its current selection and whether a save is pending, in attributes that exist for the tests. Then a sleep could become an assertion. About 33 sleeps in six editor specs fell to 4, and the component tests' helpers lost about 200 sleeps from each run of the suite.

The same idea fixed later faults. A reaction was being checked while its write was still on the way to the server, so the widget now marks itself as pending and the test waits for the mark to go. The editor saves two seconds after the last keystroke, and a test that ended inside those two seconds had its save land in the next test's clean-up. Now every test waits for the editors to be idle before it ends.

One fault of this kind was my own. `cy.url().should('include', '/')` is true of every address, so it never waited for the redirect it was written to wait for. It now waits on the path.

### Finding where the time went

In July 2026 about 59 tests took around 48 seconds each, while tests of the same shape took about 6. I added a report of slow commands to the run, and shortened one long timeout so that a wait on the wrong thing would fail quickly and name itself. The report showed the cause, which was not in the tests at all: the browser was rationing its timers. That story is under the hacks below.

### Retries that hid a fault

In August 2026 several tests failed now and then in the same way, and passed when they were tried again. A local run had four of them fail and then pass, and its report said there were no failures.

I added a diagnostic lane that the normal run never includes. It has no retries. It repeats one action many times, and each time it records what the server answered and what the page showed. The server's answer was right every time. The page was dropping a correct refresh, in about 5% of the actions measured over three runs. A visitor would have met that fault too, so the fix went into the app and not into the tests. The first diagnostic run after the fix was clean 20 times out of 20.

### Test data that failed by chance

Two faults came from random test data. A generated value sometimes broke one of the app's own validation rules, about one run in ten, and the generator now always includes the character that the rule asks for. The other was the ids, which are under the hacks.

### Fixed film data

The app's film data comes from an outside film database. In August 2026 a run reached the live service instead of the fixtures, and eight specs that depend on fixed films failed. The test stack is now pinned to its fixtures. A small smoke lane checks the live service, and it skips itself unless it is asked for.

### The order of the pipeline

Until November 2026 the component tests ran before the image was built, so one red component test stopped the pipeline and nobody saw the end-to-end result. They now run after the build, and one reporting step names every lane that failed. A PowerShell script runs the same stages on my own machine, with a log for each stage, a summary of the timings and a quick mode.

## The hacks

Each of these is a workaround I would sooner not need, and each was still in the code on 10 November 2026.

### Asking React whether a button is alive

A server-rendered button is on the page before React has attached its click handler. A click in that gap does nothing at all: no request and no error. This check waits for the property React puts on an element when its props attach. It is a hack because that property is React's private business. It guards 39 clicks. I began by guarding only the click that had last failed, and that cost a full run each time another one turned up, so in the members' specs every action button is guarded.

```ts
export const beHydrated = ($el: JQuery<HTMLElement>) => {
  const hydrated = Object.keys($el[0]).some((k) => k.startsWith('__reactProps$'));
  expect(hydrated, 'button hydrated (React props attached)').to.eq(true);
};
```

### Stopping the browser rationing its timers

Chromium cuts the timers of a page it thinks is in the background to about one a second, and Cypress runs on timers. I measured a 300 ms wait taking 1,935 ms while the machine sat at 14% CPU. The switches that turn this off did nothing when passed the documented way, because Cypress drops launch arguments for Electron with only a warning. They now arrive in an environment variable that Cypress reads as it starts, set by the script that launches each lane. Run Cypress without that script and it warns that the protection is off.

### The one sleep I could not remove

The editor is built on Slate, which notices a selection made by a test only through a handler throttled to 100 ms. Where the selection holds text, the test waits until the editor reports that text. A bare caret holds none. Two attempts at an assertion failed. The first waited for a change that never comes when the caret is already in place. The second compared the editor's selection with the browser's, which often disagree, and it caused 23 of the 24 failures in a full run. Both are written up in the helper so that nobody tries them a third time, and the helper sleeps for 300 ms, three times the throttle.

The selections themselves are built in code and announced with a `selectionchange` event, because typed shortcuts did not select reliably. So these tests do not prove that a person can select text with a mouse.

### Ids that cannot spell a swear word

The tests name their fixtures with random ids. About once in 500, an id tripped the app's own filter for offensive usernames, and the fixture failed. Ids now come from a narrower alphabet, and a unit test pins it.

### Retries

A failed end-to-end test is tried once more, an editor test up to three times more and a component test twice more. Retries cover what the guards above miss. They also hid a real fault, as the section on the diagnostic lane tells.

## Dead ends

Some of the work was withdrawn again.

In July 2026 I ran the lanes side by side: three stacks at once, then two waves of two, then none, all within two days. With three stacks the build machine thrashed and a browser process crashed. The component tests were split into parallel shards on the same day and went back to one lane the next. Both wait for a bigger machine.

Pasting an image file into the editor took four attempts in the component tests: a synthetic paste event, the real clipboard, a valid PNG, and then skipping the tests, because that harness has no way to deliver a file. Dragging with the mouse is skipped for the same kind of reason.

Two temporary diagnostic specs were added on one day in August 2026 and removed the next, once the fault they were chasing was fixed.

## How it grew

| Date              | End-to-end spec files | Component spec files | Page object files |
| ----------------- | --------------------- | -------------------- | ----------------- |
| 30 September 2025 | 12                    | 0                    | 11                |
| 31 May 2026       | 23                    | 0                    | 13                |
| 30 June 2026      | 32                    | 62                   | 14                |
| 31 July 2026      | 42                    | 71                   | 13                |
| 31 August 2026    | 61                    | 79                   | 22                |
| 10 November 2026  | 63                    | 79                   | 22                |

The last row's 63 is the 62 that the pipeline runs and the diagnostic one. About 45 of the commits between June and November 2026 are about a test that failed now and then.

## What is still wrong

As of 10 November 2026:

- Retries have only ever gone up. The editor lane still allows three.
- The end-to-end tests run at one desktop window size. A fault on a phone is found by my using a phone.
- The lanes run one after another, and the whole pipeline takes about an hour.
- A timeout I marked as temporary in July 2026 is still there.
- The docs promise more than the code keeps. They say every test has a requirement id, and most component tests use another scheme. They say specs never use raw selectors, and 32 of the 63 end-to-end spec files do.
- Dragging with the mouse and pasting an image file cannot be driven from Cypress, so those tests are skipped. Reordering is tested through the keyboard instead, and image paste in the unit tests.

## How it was written

Cypress came into the repository in June 2025, and the first real specs date from August 2025. Since June 2026 most of the work has been done with Claude Code, Anthropic's coding assistant, working under my direction: on 10 November 2026, 235 of the 354 commits that touch the Cypress folder carried its co-author line. Where a commit says so, the assistant wrote the specs without running them, and I ran them.
