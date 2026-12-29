#!/bin/bash
# balekno game asli nang versi lawas (778df35)
set -e; cd /home/user/sidoarjoverse.github.io; git pull -q --ff-only; git rm -rq --cached keliling; rm -rf keliling; git checkout 778df35 -- keliling; git status --short keliling | head -5; echo "Banjur commit + push."
