#!/usr/bin/env bash
#
# Create the administrator account, or turn an existing account into one with a new password.
# Run on the server, in a terminal (it asks for the password without showing it):
#   bash infrastructure/scripts/create-admin.sh
#
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

read -rp "Email quản trị: " ADMIN_EMAIL
read -rp "Tên hiển thị [Quản trị viên]: " ADMIN_NAME
read -rsp "Mật khẩu (ít nhất 10 ký tự): " ADMIN_PASSWORD; echo
read -rsp "Nhập lại mật khẩu: " again; echo
[ "$ADMIN_PASSWORD" = "$again" ] || { echo "LOI: hai lần nhập không giống nhau"; exit 1; }
export ADMIN_EMAIL ADMIN_NAME ADMIN_PASSWORD

echo "Đang xử lý, khoảng 30 giây..."
# -e NAME without a value: taken from this shell, so the password is never on a command line.
code=0
out="$(docker compose run --rm -T --no-deps -e ADMIN_EMAIL -e ADMIN_NAME -e ADMIN_PASSWORD \
  auth-service --app.create-admin=true </dev/null 2>&1)" || code=$?
if ! grep -E "^(OK|LOI):" <<<"$out"; then
  echo "LOI: lệnh không chạy xong. Những dòng cuối của nhật ký:"
  tail -15 <<<"$out"
fi
exit "$code"
