---
title: "How My AI Chief of Staff Runs Everything I Build"
seoTitle: "How I Built an AI Chief of Staff With Claude Code"
seoDescription: "One hub, one brain per part of my life, and one skill per job. How my AI chief of staff is put together, how a session reads it, and what still breaks."
date: "2026-12-12"
slug: "ai-chief-of-staff"
category: "AI"
excerpt: "I run a company, client sites, my own products, a volunteer group and this blog. Here is the one setup that keeps them from colliding, and how every AI session reads it."
image: "./images/ai-chief-of-staff-hero.png"
draft: false
tags:
  - AI
  - Building With AI
  - Claude Code
  - Workflows
  - Technical Strategy
---

![A hand-drawn sketch of my AI chief of staff. One hub box on the left, with lines out to four world boxes on the right, each holding a brain and its code.](./images/ai-chief-of-staff-hero.png)

<div class="prose prose-lg max-w-none mt-10">

I run a company, client websites, my own products, a volunteer group and this blog.

For a long time, each one had its own notes, its own rules and its own half-remembered decisions.

Every new AI session started from zero. I spent a lot of time explaining my own work back to it.

It got worse when I upgraded to the $200 a month Claude plan and started building in every project at once. I set up the same processes in each one, over and over. None of them stayed up to date.

Keeping them all in sync was exhausting. I needed one place that could pass every change down to all my projects.

A month ago I built a hub that sits on top of all of it. I call it my chief of staff.

[In my first post in this series](/2026/12/04/my-year-with-ai/), I said it exists. This post is how it's put together and how an AI session reads it.

I left out the real folder names. The shape is the part worth copying.

## Worlds, Brains and Repos

Every part of my life is a world. My company is one. I'm one. The volunteer group is one. There are a couple more.

Each world has one brain.

A brain is a folder of plain text files. It holds what we know, what we decided, and how the brand looks and sounds. I [tested two ways for AI to search one](/2026/12/06/rag-vs-graphify/) last week.

Every brain has the same brand folder with the same files. Colors. Voice. Audience. Logos.

So when an agent makes a poster for the volunteer group or a post for my company, it looks in the same place for both.

Code lives somewhere else, in repos. A repo holds code that runs. Knowledge never goes in one.

None of this came out right the first time. On day one, I sorted every project by type. Products, clients, experiments.

The next day I moved everything again, by world. Type told me what a thing was. World told me where its knowledge lived.

![A hand-drawn map of my AI chief of staff. The hub holds this week's top 3, an inbox, a decision log, a tools map and a daily log. Below it sit four worlds, my company, me, a volunteer group and more worlds. Each one has a brain and its code.](./images/ai-chief-of-staff-map.png)

## The Hub on Top

The chief of staff holds only what spans more than one world.

- This week's top three priorities
- An inbox, one line per idea, waiting to be filed
- A decision log
- A map of every tool I use and how they feed each other
- A daily log of every session

Every decision gets a date. "On this day, I decided this, because of that."

When something changes, I add a new dated line and mark the old one as replaced. An agent next month can see what changed and why.

The hub logged 38 decisions in its first month.

Every session ends the same way. The agent writes down what we decided, what it learned, what's still open and which files it touched.

The next session starts by reading that.

## How a Session Reads It

An AI session doesn't remember yesterday. So the setup has to hand it the right things, in the right order, every time.

1. A global rules file loads first, in every project. How to write to me, which skill handles which job, and the map of every world.
2. Then the project's own rules file. It points to the brain that project belongs to.
3. Then that brain's start list. The overview, the decisions, and the page for that client or product.
4. Then the work.
5. Then the daily log gets written, so the next session starts where this one stopped.

By the time I type my first message, the agent already knows who I am, what I care about and what we decided last week.

![A hand-drawn diagram of how a session reads the setup. First the global rules, then the project rules, then the brain, then the work, then the daily log. An arrow runs from the log back to the brain for the next session.](./images/ai-chief-of-staff-read-order.png)

## One Skill per Job

A skill is a set of written instructions the AI follows for one kind of job.

I have 154 of them installed. A few I wrote. Most come from other people's open-source packs.

At first that was a problem. Three design skills could each claim the same job, so the agent picked one at random.

So the global rules file now names one skill for each kind of job.

- Design pulls real-world references first. Then one skill builds the page, and the same skill reviews it.
- Writing has three. One for page copy, one for interface text, and a last pass that strips out anything that sounds like AI.
- Logos get drawn as code on my laptop. I see three concepts and pick one before it builds the full set of files.
- Video and images use free tools on my laptop first. A paid model runs only after I see the price and say yes.
- Blog posts go through one skill that knows my voice. No colons in titles. Short paragraphs.

When I install a skill the map doesn't name, the next session flags it.

![A hand-drawn diagram of how a request moves. The request goes to the global rules, which pick one skill, here the diagram skill. Free tools run first. A paid model runs only after I see the price and say yes. Then comes the result, and the daily log.](./images/ai-chief-of-staff-request-path.png)

## Free Checks First

Anything that costs money climbs a ladder.

Free checks run first. Types, linting, tests, builds.

Then a small paid run on only the case in question.

Then one full paid run at the end, once every fix is in.

Before any paid run, the agent tells me what it costs and what it will catch that the free checks can't. If the answer is nothing, it skips the run.

The same idea applies to the agent asking me for things. It does anything it can undo on its own. It uses logins I already have.

It asks me only for new accounts, spending over 50 cents, deleting things, deploying to production, or sending anything out into the world.

Planning runs on the strongest setting, because a better plan saves rework in every step built from it. Building runs a level lower. When a check fails, the fix moves back up a level.

And when I correct an agent, the correction becomes a check that fails. If a later session repeats the mistake, the check catches it before I do.

## This Post Went Through It Too

The words started as voice notes I dictated, filed in my personal brain.

A skill with my voice rules turned them into a draft. A last pass cleaned up anything that read like AI.

The diagrams were drawn as code, in this site's colors, with a hand-drawn look. No image model. One skill now handles every diagram like these, so the next one looks like it belongs with the last.

When the post ships, the audio version records itself.

My part was the voice notes and the decisions.

## What Still Breaks

The hub only runs when I start it. I'm still the one who opens every session and reads every answer.

I run at least four AI agents a day, each on a different job. When one finishes, I start the next.

What I want next is one page that shows every agent at once and only the decisions that need me. Everything sent out into the world stays my click.

I'm not there yet. The structure is.

If you built your own chief of staff, what would it need to know about you first?

</div>
