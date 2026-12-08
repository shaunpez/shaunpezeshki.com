---
title: "I Tested RAG and Graphify on My Company's AI Brain"
seoDescription: "My AI agents pull context from my company's brain. I tested RAG and Graphify's knowledge graph on 20 questions to find the cheapest way to retrieve one fact."
date: "2026-12-06"
slug: "rag-vs-graphify"
category: "AI"
excerpt: "My AI agents pull context from my company's brain before they do anything. I wanted the cheapest way for them to retrieve one fact, so I tested two retrieval methods on the same twenty questions."
image: "./images/graphify-knowledge-graph.jpg"
draft: false
tags:
  - AI
  - Building With AI
  - RAG
  - Graphify
  - Knowledge Management
---

![Graphify's knowledge graph of my company's brain, about 500 concepts as dots colored by topic, with lines for the connections it found](./images/graphify-knowledge-graph.jpg)

<div class="prose prose-lg max-w-none mt-10">

Every part of my work has what I call a brain.

It's the knowledge base my AI agents work from. A Git repo of Markdown files with the decisions I've made, client details, brand rules and a daily log of what happened.

Before my agents do anything, they load context from it.

The idea comes from Andrej Karpathy, who [wrote about using AI to keep a personal wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f). You drop in raw sources. The AI keeps a wiki on top of them. A rules file tells it how.

I run my company, [Up High Studio](https://uphighstudio.com/), this way now.

But the brain keeps growing, and that made me wonder.

When an agent needs one fact from the brain, what's the cheapest way to retrieve it?

I'm on the $200 Claude plan, so this isn't about my bill today. It's about waste.

Every token an agent spends searching the brain is a token it isn't spending on the actual work. It also takes up room in the agent's context window. And if this ever turns into something my clients use, those tokens cost real money.

## Two Ways to Search the Same Brain

The first is RAG, short for retrieval-augmented generation. It sounds complicated. The idea is simple.

You split the brain's files into small chunks. An embedding model turns each chunk into a vector, a list of numbers that captures its meaning. When a question comes in, it gets turned into a vector too, and you pull the chunks closest to it.

I ran the embedding model, nomic-embed-text, on my own Mac with Ollama. It cost nothing.

The second is Graphify. It reads the brain and builds a knowledge graph. Every concept becomes a node, and every connection between two concepts becomes an edge.

My agents already query this graph before they search anything else. I wanted to know if that's the right call.

Then I added one more step to RAG. I took the top twenty chunks and asked Claude to pick the best five.

That's called re-ranking. I wanted to see if it was worth the extra tokens.

I started from Anthropic's retrieval guide in the Claude Cookbooks and built the rest around my company's brain.

## How I Tested It

I wrote twenty questions about my company where I already knew the answer, down to the file and line.

Questions like "Why doesn't the profit and loss chart use green and red?" and "What's our rule for naming clients in posts?"

Then I scored each method three ways.

- Did the right file show up in the top five?
- Did the right passage show up?
- How high did the right answer rank? That one's called MRR, short for mean reciprocal rank. A score of 1.0 means it came first every time.

## What Happened

| Method | Right file in top 5 | Right passage in top 5 | MRR | Tokens per question |
|---|---|---|---|---|
| RAG | 95% | 90% | 0.76 | about 830 |
| RAG, re-ranked by Claude | 95% | 95% | 0.95 | about 910, plus about 3,470 to re-rank |
| Graphify, first 5 places | 85% | 50% | 0.36 | |
| Graphify, whole answer | 90% | 60% | 0.37 | about 1,730 |

The last row counts a hit anywhere in Graphify's full answer, not only its first five places.

Plain RAG did well on its own. Right file 95% of the time. Right passage 90%.

Re-ranking with Claude pushed the right answer to the top almost every time. MRR went from 0.76 to 0.95.

Graphify usually landed in the right file. Its first pick was in the right file for 14 of 20 questions.

But it pointed at the right passage only about half the time.

## Why the Numbers Look Backwards

You'd expect a knowledge graph to be the cheaper option. It wasn't.

Of the 503 nodes in Graphify's graph, 221 don't point to a specific line.

So when Graphify says the answer is in a file, the agent still has to open the file and read it.

Graphify hands over about 1,730 tokens per question, and all of it is pointers. The reading comes after, and that costs more.

RAG hands over about 830 tokens. Those are the chunks themselves.

Two answers never showed up in Graphify at all. One was my rule about when I can name a client in public. The other was my list of who's off-limits for cold outreach.

Neither became a node when the graph was built. As far as Graphify knew, they didn't exist.

To be fair, Graphify does something this test doesn't measure. It shows how ideas connect.

Ask it for the path between two nodes and it walks the edges that link them. That's useful.

It's a different job from finding one fact on one line. For that job, RAG won.

## What It Cost

All of this ran for free. Embeddings and search ran on my Mac. Claude ran through Claude Code on my plan, with no API key.

At API prices, a re-rank costs about six cents. A fully answered question costs about ten.

One full scoring run with re-ranking comes to about $1.25.

## What I'm Doing Next

This test covered one brain. Next I'm running it across all of them, about 9.8 MB of Markdown.

And I have a decision to make.

My agents query Graphify first, before anything else. After seeing these numbers, should they?

</div>
