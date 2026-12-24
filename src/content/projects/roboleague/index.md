---
title: "RoboLeague Competition Database"
summary: "A SQL Server database that runs a robotics competition league: teams, robots, matches, inspections and awards, taken from an EER model to 30 constrained tables."
featured: true
order: 71
tags: ["SQL Server", "T-SQL", "EER Modelling", "Database Design"]
cover: ./cover.png
coverAlt: "The EER diagram of the league, colour-coded: teams, events, matches and awards in orange, people and their roles in blue, robots and components in green, association classes in pink."
metrics:
  - value: "30"
    label: "tables from one EER model"
  - value: "8"
    label: "reporting queries"
---

RoboLeague manages a robotics competition league over a season: the organisations and
teams, the people involved, the robots and the parts they are made of, and everything that
happens at an event, from registration and matches to inspections and awards. It was a solo
project for the Principles of Database Systems course.

The hard part was the modelling. A person can be a team member, a volunteer or both, and a
volunteer can be a referee, a judge and an inspector at once, while a component is exactly
one of kit, purchased or custom. Matches and inspections are weak entities, numbered within
their event. The relational model keeps those rules through composite keys, foreign keys
and check constraints, so a purchased part cannot carry a custom part's build hours.

![The relational model in SQL Server: 30 tables with their columns, types and keys, linked by foreign keys.](./relational-model.png)

The database holds an invented season of five events, ten teams and 32 matches. Eight
queries answer questions a league would ask: which teams score above the average, which
robots failed inspection on weight, and which mentors also volunteer, a possible conflict
of interest.

![Query result: the four teams whose average qualification score beats the league average, led by Polytech Titans at 116.86 over 14 matches.](./above-average-teams.png)
