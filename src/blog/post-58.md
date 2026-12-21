---
title: "The AI I Build With Won't Help Make AI Cheaper"
seoTitle: "Anthropic Blocks Claude From Pretraining Research"
seoDescription: "Anthropic's next Opus model will refuse pretraining research. What the block covers, the safety case, the money behind it, and what it means for open source models."
date: "2026-12-21"
slug: "claude-pretraining-research-block"
category: "AI"
excerpt: "Anthropic says Claude will stop helping make AI cheaper to build. I think it's about safety, money and open source models all at once."
image: "./images/claude-pretraining-research-block.jpg"
draft: false
tags:
  - AI
  - Claude Code
  - Technical Strategy
  - Technology Adoption
---

![A long, empty aisle between rows of server racks in a data center](./images/claude-pretraining-research-block.jpg)

<div class="prose prose-lg max-w-none mt-10">

Anthropic, the company behind Claude, just put a new guardrail on its own AI.

I build almost everything with Claude. [My whole chief of staff runs on it](/2026/12/12/ai-chief-of-staff/). So when the people who make my tools change what those tools will do, I pay attention.

Some people are calling this a ban on AI research. It's narrower than that. And I think there's more going on than the announcement says.

## What Anthropic Announced

On December 18, Anthropic co-founder Sam McCandlish published [Expanding our safeguards on AI research](https://www.anthropic.com/news/expanding-safeguards-ai-research).

Starting with the next Opus model, Claude will refuse to help with pretraining research.

Pretraining is the first stage of building a large language model. It's where the model learns from a huge pile of text.

Here is what gets blocked.

- Pretraining data
- Tokenizers, the part that chops text into pieces a model can read
- Model architectures
- Optimizers
- Scaling research

It applies to everyone by default. Most other coding and machine learning stays open.

Anyone can still do this research. Claude just won't be the one helping.

## The Safety Case

The post centers on something called compute multipliers.

A compute multiplier is an idea that lets you build the same model with less computing power. A good one might cut the chips you need in half. Stack three and you need an eighth.

Anthropic's worry is that Claude is getting good at finding them. Something that took a team of people a year might take a model hours.

They list three risks.

1. Dangerous models spread, because anyone could build one without safeguards.
2. Progress outruns human control, as models help build better models.
3. China catches up, since ideas are harder to keep at home than chips.

I don't think those risks are made up. There is a real security side to this.

## The Money Case

There's also a business side the post doesn't lead with.

Anthropic has committed to at least $518 billion in computing infrastructure over about a decade, according to [a Reuters report on its IPO filing](https://money.usnews.com/investing/news/articles/2026-09-29/anthropics-518-billion-ai-buildout-hinges-largely-on-deals-that-cannot-be-canceled-filing-shows). About 80% of that can't be canceled.

If someone else makes AI cheaper to build and run, that bill doesn't shrink.

And Anthropic's own internal models are exempt from the block. The company keeps the ability for itself and takes it away from everyone else.

So I think both things are true. They believe the safety risks. They also need to protect what they've already spent.

## The Open Source Part

This is the part I think matters most.

Open source models are models anyone can download and run on their own computer. No company in the middle. No monthly plan.

Every compute multiplier makes those models cheaper to train and easier to run on smaller machines. Teams like Unsloth already help people train models on a single graphics card.

Blocking Claude from this work slows that down. I think part of the goal is steering people away from open source models and toward the big hosted ones.

I see a lot of value in open source. You should be able to run your own model, on your own computer, to build what you want. Nobody deciding which problems you're allowed to solve.

But I also see the risk.

As these models get easier to run, it takes less and less skill to run one with no safety rules. That includes people who want to do real harm.

I don't think there's a clean answer here. The same thing that gives you freedom gives someone else a tool you wouldn't want them to have.

## Where That Leaves Me

[I spent this year building with AI](/2026/12/04/my-year-with-ai/). Websites, systems, tools. None of it touches pretraining, so on paper this changes nothing for me.

But I pay for the top Claude plan. And the company I pay just wrote down a kind of work its best models will do for itself and not for its customers.

I'd trust it more if the rules applied to Anthropic too, or if every lab played by the same ones.

Here is what I'm watching next.

- Whether the blocks spread to more kinds of AI work, which the post says could happen
- Whether open source models keep getting cheaper to run anyway
- Whether other labs follow, or a law puts every lab under the same rules

Should the power to run your own AI belong to you, even if it means some people will misuse it?

</div>
