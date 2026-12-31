---
# The jobs, skills and certificates are those of Thomas's CV: a change to one belongs in the other too.
history:
  - employer: Volue
    title: QA Engineer
    period: January 2025 to now
    summary: A software suite that links energy companies to Great Britain's Balancing Mechanism, which keeps supply and demand on the grid matched, to ancillary services and to Elexon. I have tested every product in it.
    points:
      - 'As the only engineer writing test automation, designed and built the end-to-end framework (Java, Spring, Cucumber, JUnit) from my own prototype. It covers the system favoured by over half of active BM participants: the EDT and EDL links, the non-BM API, trading and reconciliation.'
      - Replaced manual testing with a regression run on every new release, with large time savings on the new BMU process. Everyone who tests a ticket uses it, so only new features are tested by hand and support calls have fallen.
      - Built it on a scenario store addressed by JSONPath, so REST and queue drivers plug in without changing steps or endlessly adding the same assertions. Adding more products was easy and low cost.
      - "Made the suite dependable against a test system that keeps its own market state and cannot be reset: each test checks its own preconditions and skips when the market rules that configuration out, compares the state before and after, and uses the grid's own rules to reach known values at pinned times."
      - Ran exploratory, load, spike and soak tests in k6 against key services, with speculative and realistic loads, and produced real gains.
      - Sole tester of our GC0166 Dispatch integration, the Grid Code change for batteries and other limited-duration assets, released ahead of its deadline, and of our move to the Open Balancing Platform.
      - 'Brought into API design: I review specifications and our OpenAPI definitions before release for missing operations, conflicting formats, mismatched types and unmarked required or nullable fields.'
  - employer: Cubic Transportation
    title: Software Development Engineer in Test (SDET)
    period: October 2019 to July 2024
    summary: Ticketing, payment and security systems for public transport. Joined as Associate SDET and was promoted to SDET after three years. Usually on two or more projects at once, and often helping teams in other countries.
    points:
      - 'Cryptography tools, three years. Sole tester of every internal cryptography tool. Designed and wrote a behaviour-driven development (BDD) framework in C#, run from the command line, with a full test matrix for each tool. Adding a test became quicker than testing by hand, so manual regression testing went to zero, and the team went on extending the framework after I moved on.'
      - On the same team, gave the older tools full regression suites as they were updated, was interim Scrum Master for six months, and coached the developers in test-driven development.
      - NFC for ticket gates, 2023 to 2024. Chosen because its transactions rest on cryptography. Tested card transactions with NXP NFC cards in C++ with GoogleTest, including protobuf messages and memory manipulation, and tracked down rare NFC errors.
      - On that project, was a tester for the next-generation ticket gates delivered for the Elizabeth line, as Lead Tester for two SAFe teams, and took part in their sign-off ceremonies. Reviewed pull requests and paired with the developer on features and their tests.
      - A rail ticketing bid. Built the test framework for the Kafka topics of a real-time ticketing system.
      - 'Product platform, from 2019. Regression testing and test automation for the microservice platform that Cubic sells to cities: feature, accessibility and integration testing. Later fixed its Jenkins pipelines, as the tester most at home with servers and virtualisation.'
skills:
  - group: Test automation
    items:
      [
        Cucumber,
        JUnit,
        TestNG,
        SpecFlow,
        NUnit,
        GoogleTest,
        Selenium,
        Cypress,
        Playwright,
        Jest,
        Vitest,
        pytest,
        Pester,
        Postman,
        k6,
      ]
  - group: Languages
    items: [Java (Spring), 'C#', C++, TypeScript, JavaScript, Python, PowerShell, SQL]
  - group: APIs and messaging
    items: [REST, OpenAPI, Kafka, Message queues, protobuf]
  - group: Security
    items: [Cryptography, Key management, NFC cards, API authentication]
  - group: Build and delivery
    items: [Jenkins, Docker, Git, SonarQube, Artifactory, Testcontainers]
  - group: Data
    items: [PostgreSQL, SQL Server, SQLite, Redis]
  - group: Ways of working
    items: [BDD, TDD, Scrum, SAFe, Jira, Confluence, TestRail]
qualifications:
  - title: Computer Science degree
    issuer: University in the UK
    period: 2016 to 2019
  - title: Certified Tester
    issuer: ISTQB
    period: '2021'
  - title: Certified ScrumMaster
    issuer: Scrum Alliance
    period: '2020'
---

I'm a software engineer in test. I have built test automation since 2019, and I design the frameworks as well as the tests. At Cubic Transportation, where I worked until 2024, my framework took a team's manual testing to zero. Since January 2025 I have been at Volue, as the only engineer writing test automation for the software that links energy companies to Great Britain's Balancing Mechanism.

What I'm good at is the structure of software: working out where the boundaries go, defining each interface fully, and keeping hold of the details. I read a specification as a contract, which is how I find the gaps before they are built. Most of that has gone into test frameworks, and it is also how I build my own software.

Outside work I build and ship that software as hotdog.studio. The finished things are under [Projects](/projects), and the smaller ones are under [Side quests](/side-quests). I also take photographs on hikes, and the albums are under [Photos](/photos). The rest of my spare time goes on bouldering, houseplants and card games with friends.
