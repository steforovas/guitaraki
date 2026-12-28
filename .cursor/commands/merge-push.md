---
name: merge-push
description: Merge the current branch into main and push main to origin
---

# Merge into main and push

Merge the current branch into `main` and push `main` to `origin`.

## Steps

1. Record the current branch name.
2. If the working tree has uncommitted changes, stop and report them. Do not stash, commit, or discard.
3. If the current branch is already `main`, skip the merge and only push `main` to `origin`.
4. Check out `main` and pull `origin/main` with a fast-forward-only pull.
5. Merge the recorded branch into `main`.
6. If the merge has conflicts, stop and report them. Do not push.
7. Push `main` to `origin`.
8. Check out the recorded branch.

## Safety

- Never force-push.
- Never skip hooks.
- Never update git config.
- Do not merge or push any branch other than `main`.

## Result

Reply with the merged branch, whether the push succeeded, and the current branch.
