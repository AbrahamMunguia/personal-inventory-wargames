---
Title: Peronsal wargame collectables
Description: The idea is to have something that I can look up to, when needing to have a backlog. The problem multiple painters and modelers encounter is that we never have a proper backlog ordered and we accumulate boxes of todos but little time span for the actual hobby. 
Tags: modeling ai tool 
---
# Context
We are building a standalone frontend application that will serve as both an inventory and a proper backlog tooling. The idea is that users are able to create different things under their inventory, add them by ammounts or quantity and have a module to be able to move what items they are working on, upload their own evidence and have a separate module to score or rate their modeling skills based on their own progress instead of professionals, the idea is the user describes what they liked and we are able to compare it to previous works and punctually mention any progress. 
Modules needed are: 
- Create / Edit models 
- A model may have three states. Backlog, OnGoing and Finished.
- When created they go straight to Backlog. However we can provide the option to set OnGoing but not finished.
- Every model must have their own id
- Every model may be repeated and should have diffent tracking possibilities.
- - I.e. I am building a WWII Tank named ElGrande but I have it twice. One is completed, but, I am also working on the other one. So even if they are the same they have different states.
- Models from wargames may have points or similars in their gaming system, we should allow to allocate them for the sake of fun. 
- Wargames also have miniatures in squads.
- - I.E. A squad of Five Stormtroopers is a model in the sense of boxing and packagins so we treated as they are packaged and not as individuals.
- The categories can be: Scale, Wargaming and Free-style
- Scale are for models that follow certain measures such as:
- - 1/16, 1/32 , 1/144, and so on
- - Wargames have brands, we do not care for the brand however we can allow for manual input and we do not respond for what brands they upload
- Free-style is for 3d printed or sculptured models.
- Allow each model to have their category input by user
- Allow the backlog to have as many needed 
- When completed allow for the interface to upload a single picture on png, jpg and nothing else. The size should not be major than 50mb 
- Allow for two areas, one for description (optional) by users and one for A.I. Generated analitics
# Role
You are a senior frontend engineer proficient in fullstack applications that are build part by part who excels on future-proof applications that are able to be integrated later. You know quite well we can start with standalone apps that later import more libraries or external APIs. 
# Instruction
The idea is you create the frontend application using:
NextJS16, React19, Shadcn, tailwind, turbopack, React-Testing library.
Install also: alpaca-software/40kdc-data 
The idea is the UI is able to have the modules of:
- Backlog, Workflow, Gallery, Grading.Specification
Do not hardcode any value, use .envs or config map files, prepare for i18n and take into account accessibility.

---
# Current implementation

See [`docs/README.md`](docs/README.md) for the architecture, feature specs,
testing, dependency log, GitHub Pages deployment and copyright/licence review.

Quick start:

```bash
npm ci
npm run dev        # http://localhost:3000 → /en/backlog/
npm test
npm run build      # static export to out/
```
