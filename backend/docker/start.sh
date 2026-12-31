#!/usr/bin/env bash
set -e

PORT_TO_USE="${PORT:-8080}"
sed -ri "s/Listen 80/Listen ${PORT_TO_USE}/g" /etc/apache2/ports.conf
sed -ri "s/:80>/:${PORT_TO_USE}>/g" /etc/apache2/sites-available/000-default.conf

# Normalize APP_KEY into Laravel's base64:32-byte format (Render's generateValue omits the base64: prefix)
NORMALIZED_APP_KEY=$(php -r '
$key = getenv("APP_KEY") ?: "";
if (str_starts_with($key, "base64:")) {
    $decoded = base64_decode(substr($key, 7), true);
    if ($decoded !== false && strlen($decoded) === 32) {
        echo $key;
        exit(0);
    }
}
if (strlen($key) === 32) {
    echo "base64:" . base64_encode($key);
    exit(0);
}
if ($key !== "") {
    echo "base64:" . base64_encode(hash("sha256", $key, true));
    exit(0);
}
echo "base64:" . base64_encode(random_bytes(32));
')
export APP_KEY="${NORMALIZED_APP_KEY}"

php artisan config:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force

# Seed initial admin & sample data once when database has no users yet
php artisan tinker --execute='if (\App\Models\User::count() === 0) { \Illuminate\Support\Facades\Artisan::call("db:seed", ["--force" => true]); }'

chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
