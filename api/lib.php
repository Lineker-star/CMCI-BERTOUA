<?php
// Shared by mail.php and share.php. config.php is written by scripts/postbuild.mjs.
declare(strict_types=1);
require __DIR__ . '/config.php';
ini_set('display_errors', '0');

function site(): string { return SITE; }

/** Calls Supabase as the visitor (or as nobody). Returns [status, decoded body]. */
function supabase(string $path, ?array $body = null, string $token = ''): array {
    if (SUPABASE_URL === '') return [503, null];
    $h = ['apikey: ' . SUPABASE_KEY, 'Accept: application/json'];
    if ($token !== '') $h[] = 'Authorization: Bearer ' . $token;
    $c = curl_init(SUPABASE_URL . '/rest/v1/' . $path);
    if ($body !== null) { $h[] = 'Content-Type: application/json'; curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($body ?: new stdClass(), JSON_UNESCAPED_UNICODE)); }
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $h, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 15]);
    $r = curl_exec($c);
    $s = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
    return [$s, is_string($r) ? json_decode($r, true) : null];
}
function e(?string $s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function absolute(?string $url): string { return !$url ? site() . '/og.jpg' : ($url[0] === '/' ? site() . $url : $url); }
