#!/bin/bash
# MUNG yen pemilik wis ngomong "pasang": versi entheng dadi game asli
set -e; cd /home/user/sidoarjoverse.github.io; git pull -q --ff-only; (cd /home/user/video-siap/dunia-realis/bangun && node bangun.mjs /home/user/sidoarjoverse.github.io/keliling)
git status --short keliling | head; echo "Priksa disik, banjur commit + push."
