/**
 * Seed demo data for Lumina AI-LMS.
 * Run: npm run db:seed
 * All demo accounts use the password: password123
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const PW = "password123";

async function main() {
  console.log("Seeding Lumina…");
  const passwordHash = await bcrypt.hash(PW, 10);

  // Clean slate (order matters for FKs handled by cascade, but be explicit).
  await db.embedding.deleteMany();
  await db.attemptAnswer.deleteMany();
  await db.quizAttempt.deleteMany();
  await db.question.deleteMany();
  await db.quiz.deleteMany();
  await db.submission.deleteMany();
  await db.assignment.deleteMany();
  await db.lessonProgress.deleteMany();
  await db.material.deleteMany();
  await db.lesson.deleteMany();
  await db.module.deleteMany();
  await db.enrollment.deleteMany();
  await db.forumPost.deleteMany();
  await db.forumThread.deleteMany();
  await db.userBadge.deleteMany();
  await db.xpEvent.deleteMany();
  await db.certificate.deleteMany();
  await db.recommendation.deleteMany();
  await db.pathStep.deleteMany();
  await db.course.deleteMany();
  await db.badge.deleteMany();
  await db.user.deleteMany();

  // --- Badges ---------------------------------------------------------------
  const badges = await Promise.all(
    [
      // Student badges
      { key: "first-steps", name: "First Steps", description: "Completed your first lesson", icon: "footprints", audience: "STUDENT" },
      { key: "quiz-ace", name: "Quiz Ace", description: "Scored 100% on a quiz", icon: "target", audience: "STUDENT" },
      { key: "streak-7", name: "On Fire", description: "7-day learning streak", icon: "flame", audience: "STUDENT" },
      { key: "curious", name: "Curious Mind", description: "Asked the AI tutor 10 questions", icon: "sparkles", audience: "STUDENT" },
      { key: "finisher", name: "Finisher", description: "Completed a full course", icon: "trophy", audience: "STUDENT" },
      // Instructor badges
      { key: "course-creator", name: "Course Creator", description: "Created your first course", icon: "book", audience: "INSTRUCTOR" },
      { key: "published-author", name: "Published Author", description: "Had a course approved & published", icon: "badge-check", audience: "INSTRUCTOR" },
      { key: "quiz-author", name: "Quiz Author", description: "Created your first quiz", icon: "file-question", audience: "INSTRUCTOR" },
      { key: "mentor", name: "Mentor", description: "Answered a student in the forum", icon: "messages", audience: "INSTRUCTOR" },
    ].map((b) => db.badge.create({ data: b })),
  );
  const badgeId = (key: string) => badges.find((b) => b.key === key)!.id;

  // --- Users ----------------------------------------------------------------
  const admin = await db.user.create({
    data: { name: "Admin", email: "admin@lumina.edu", passwordHash, role: "ADMIN" },
  });

  const instructor = await db.user.create({
    data: {
      name: "Avijit Biswas",
      email: "instructor@lumina.edu",
      passwordHash,
      role: "INSTRUCTOR",
      bio: "Lecturer, Department of Computer Science and Engineering.",
    },
  });

  const students = await Promise.all(
    [
      { name: "Wafial Hasnat Laisa", email: "laisa@lumina.edu", xp: 340, streak: 5 },
      { name: "Ariful Islam", email: "ariful@lumina.edu", xp: 180, streak: 2 },
      { name: "Md. Taifur Hossain", email: "taifur@lumina.edu", xp: 520, streak: 8 },
      { name: "Demo Student", email: "student@lumina.edu", xp: 60, streak: 1 },
    ].map((s) =>
      db.user.create({
        data: { ...s, passwordHash, role: "STUDENT", lastActiveOn: new Date() },
      }),
    ),
  );

  // --- Course: Software Engineering ----------------------------------------
  const course = await db.course.create({
    data: {
      title: "Introduction to Software Engineering",
      slug: "intro-software-engineering",
      description:
        "Learn how real software is built — from requirements and process models to design, testing, and Agile delivery. A practical, project-driven introduction.",
      category: "Computer Science",
      level: "Beginner",
      coverColor: "#6366f1",
      published: true,
      reviewStatus: "APPROVED",
      instructorId: instructor.id,
    },
  });

  const lessons: { title: string; content: string; material: { title: string; type: string; text: string } }[] = [
    {
      title: "What is Software Engineering?",
      content: "An overview of software engineering as a discipline.",
      material: {
        title: "SE Fundamentals (Notes)",
        type: "NOTE",
        text: `Software engineering is the systematic application of engineering principles to the design, development, testing, and maintenance of software. Unlike ad-hoc programming, software engineering emphasizes process, quality, and the ability to build large systems that many people can maintain over time. A software process is a set of activities and outcomes that produce a software product. The four fundamental activities common to all processes are software specification, software development, software validation, and software evolution. Good software must deliver the required functionality and performance, and it must be maintainable, dependable, efficient, and usable. Maintainability means software can evolve to meet changing needs. Dependability includes reliability, security, and safety. Efficiency relates to responsiveness and resource usage. Usability concerns how easily the intended users can work with the system.`,
      },
    },
    {
      title: "Software Process Models",
      content: "Comparing the major software development process models.",
      material: {
        title: "Process Models (Notes)",
        type: "NOTE",
        text: `A software process model is an abstract representation of a software process. The waterfall model organizes development into sequential phases: requirements, design, implementation, testing, and maintenance. Each phase must be completed before the next begins, which makes waterfall simple but inflexible when requirements change. Incremental development builds the system in increments, delivering working software early and often. The spiral model is risk-driven and combines iterative development with systematic risk assessment. Reuse-oriented engineering builds systems by integrating existing components. Choosing a process model depends on the type of system, the stability of requirements, and the experience of the team. For projects with changing requirements and a need for fast feedback, iterative and Agile approaches are usually preferred over the rigid waterfall model.`,
      },
    },
    {
      title: "Agile Software Development",
      content: "The values, principles, and practices of Agile.",
      material: {
        title: "Agile Methods (Notes)",
        type: "NOTE",
        text: `Agile methods are iterative development approaches that focus on delivering working software quickly and responding to change. The Agile Manifesto values individuals and interactions over processes and tools, working software over comprehensive documentation, customer collaboration over contract negotiation, and responding to change over following a plan. In Agile, work is divided into short iterations called sprints, typically one to four weeks long. Each sprint produces a potentially shippable increment of the product. Scrum is a popular Agile framework that uses roles such as the Product Owner, the Scrum Master, and the Development Team. The product backlog is a prioritized list of features. During sprint planning the team selects backlog items to complete. Daily stand-up meetings keep the team synchronized. At the end of each sprint a review and a retrospective help the team inspect and adapt. Agile is well suited to projects where requirements change and continuous customer feedback is valuable.`,
      },
    },
    {
      title: "Requirements Engineering",
      content: "Eliciting, analyzing, and specifying requirements.",
      material: {
        title: "Requirements (Notes)",
        type: "NOTE",
        text: `Requirements engineering is the process of finding out, analyzing, documenting, and checking the services a system should provide and the constraints under which it operates. Functional requirements describe what the system should do, such as specific features and behaviors. Non-functional requirements describe quality attributes and constraints, such as performance, security, reliability, and usability. A user story is a short description of a feature told from the perspective of the user, often written as: as a role, I want a goal, so that a benefit. Acceptance criteria define the conditions a feature must satisfy to be accepted. Requirements must be complete, consistent, and verifiable. Poorly understood requirements are a leading cause of project failure, so validation with stakeholders is essential.`,
      },
    },
    {
      title: "Software Testing",
      content: "Verification and validation strategies.",
      material: {
        title: "Testing (Notes)",
        type: "NOTE",
        text: `Software testing is the process of executing a program to find defects and to demonstrate that the software meets its requirements. Verification asks whether we are building the product right, while validation asks whether we are building the right product. Unit testing checks individual components in isolation. Integration testing checks that components work together. System testing evaluates the complete system against its requirements. Acceptance testing is performed by or for the customer to decide whether to accept the system. Test-driven development is a practice where tests are written before the code. Good tests are repeatable and automated where possible, allowing fast feedback during continuous integration.`,
      },
    },
  ];

  const module = await db.module.create({
    data: { courseId: course.id, title: "Core Concepts", order: 0 },
  });

  const lessonRecords = [];
  for (let i = 0; i < lessons.length; i++) {
    const l = lessons[i];
    const lesson = await db.lesson.create({
      data: {
        moduleId: module.id,
        title: l.title,
        order: i,
        content: l.content,
        materials: {
          create: {
            title: l.material.title,
            type: l.material.type,
            textContent: l.material.text,
          },
        },
      },
    });
    lessonRecords.push(lesson);
  }

  // --- Quiz -----------------------------------------------------------------
  const quiz = await db.quiz.create({
    data: {
      courseId: course.id,
      title: "Process Models & Agile — Quick Check",
      description: "Test your understanding of process models and Agile.",
      published: true,
      questions: {
        create: [
          {
            type: "MCQ",
            prompt: "Which process model is best when requirements change frequently?",
            options: JSON.stringify(["Waterfall", "Agile", "Big Bang", "V-Model"]),
            correctAnswer: "Agile",
            explanation: "Agile embraces change through short iterations and feedback.",
            difficulty: "Easy",
            topic: "Agile",
            points: 1,
            order: 0,
          },
          {
            type: "TRUE_FALSE",
            prompt: "True or False: In the waterfall model, each phase must finish before the next begins.",
            options: JSON.stringify(["True", "False"]),
            correctAnswer: "True",
            explanation: "Waterfall is strictly sequential.",
            difficulty: "Easy",
            topic: "Process Models",
            points: 1,
            order: 1,
          },
          {
            type: "MCQ",
            prompt: "In Scrum, who owns and prioritizes the product backlog?",
            options: JSON.stringify(["Scrum Master", "Product Owner", "Developer", "Tester"]),
            correctAnswer: "Product Owner",
            explanation: "The Product Owner manages and prioritizes the backlog.",
            difficulty: "Medium",
            topic: "Agile",
            points: 1,
            order: 2,
          },
          {
            type: "SHORT",
            prompt: "In one sentence, explain the difference between verification and validation.",
            options: JSON.stringify([]),
            correctAnswer:
              "Verification checks we are building the product right; validation checks we are building the right product.",
            explanation: "Verification = right process; validation = right product.",
            difficulty: "Medium",
            topic: "Testing",
            points: 2,
            order: 3,
          },
        ],
      },
    },
  });

  // --- Assignment -----------------------------------------------------------
  await db.assignment.create({
    data: {
      courseId: course.id,
      title: "Mini Project: Choose a Process Model",
      description:
        "Pick a software project idea and justify which process model you would use and why. 300–500 words.",
      maxPoints: 100,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // --- Enrollments & progress ----------------------------------------------
  for (const s of students) {
    const progress = s.email === "taifur@lumina.edu" ? 60 : s.email === "laisa@lumina.edu" ? 40 : 20;
    await db.enrollment.create({
      data: { userId: s.id, courseId: course.id, progress },
    });
  }

  // A couple of lesson completions for the top student + XP events.
  const taifur = students.find((s) => s.email === "taifur@lumina.edu")!;
  for (const lesson of lessonRecords.slice(0, 3)) {
    await db.lessonProgress.create({
      data: { userId: taifur.id, lessonId: lesson.id, completed: true, completedAt: new Date() },
    });
  }
  await db.xpEvent.create({ data: { userId: taifur.id, amount: 60, reason: "Completed 3 lessons" } });
  await db.userBadge.create({ data: { userId: taifur.id, badgeId: badges[0].id } });

  // --- Forum ----------------------------------------------------------------
  const thread = await db.forumThread.create({
    data: {
      courseId: course.id,
      userId: students[0].id,
      title: "When should we prefer Agile over Waterfall?",
      body: "I get that Agile handles change well, but are there cases where Waterfall is actually better?",
    },
  });
  await db.forumPost.create({
    data: {
      threadId: thread.id,
      userId: instructor.id,
      body: "Great question — Waterfall can suit projects with very stable, well-understood requirements (e.g., some safety-critical or contractual systems).",
    },
  });

  // Instructor has built & published a course, authored a quiz, and helped in the
  // forum — award the matching teacher badges so the demo has data to show.
  await db.userBadge.createMany({
    data: ["course-creator", "published-author", "quiz-author", "mentor"].map((k) => ({
      userId: instructor.id,
      badgeId: badgeId(k),
    })),
  });

  console.log(`✓ Seeded: 1 admin, 1 instructor, ${students.length} students, 1 course, ${lessonRecords.length} lessons, 1 quiz, ${badges.length} badges.`);
  console.log(`✓ Login with any of these / password: ${PW}`);
  console.log(`  admin@lumina.edu · instructor@lumina.edu · student@lumina.edu`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
