# GIT Commands Documentation

This document shows common git commands related to the project.

- checkout dev branch (or other than the default)

```text
  clone repository
  git branch --all
  git switch dev # activates 'dev' in the active branch view
  git branch --set-upstream-to=origin/dev # push pull without specifying the remote or branch names
  git pull
  git checkout -b fix/names
    add, commit ...
  git push --set-upstream origin fix/names # creates a branch on the remote server 'fix/names' with the changes
      # subsequent changes can be made with 'git push' only, to this remote branch (copy of local branch)

  merge the branch on github to whatever branch
  delete remote branch after successful merge.
  git checkout dev # step away from fix/names
  git branch -d fix/names # delete local branch.
      i want delete a local branch 'git branch -d fix/names'. got error 'error: cannot delete branch 'fix/names' used by worktree at ...
      resolve problem:
      git worktree list # see if we stay in the branch we want to delete

  git branch --set-upstream-to=origin/dev # we stay inf 'dev' branch so we can easy pull
  git pull
  ``
```
