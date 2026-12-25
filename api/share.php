<?php
// An article published since the last build has no page of its own yet. This answer carries its title and
// photo, so that Facebook, WhatsApp… show a proper preview, and takes readers to the live article.
declare(strict_types=1);
require __DIR__ . '/lib.php';
$lang = in_array($_GET['lang'] ?? '', ['fr', 'en', 'es', 'ar', 'zh', 'ko'], true) ? $_GET['lang'] : 'fr';
$slug = preg_match('/^[a-z0-9-]{1,200}$/', (string) ($_GET['slug'] ?? '')) ? (string) $_GET['slug'] : '';
[$status, $rows] = $slug ? supabase('posts?select=*&is_published=eq.true&slug=eq.' . $slug) : [404, null];
if ($status === 200 && !$rows) {
    http_response_code(404);
    readfile(dirname(__DIR__) . '/404.html');
    exit;
}
$p = $rows[0] ?? [];
$tr = $p['translations'][$lang] ?? [];
$title = $tr['title'] ?? $p['title'] ?? 'CMCI Bertoua';
$text = $tr['excerpt'] ?? $p['excerpt'] ?? mb_substr(strip_tags($tr['body'] ?? $p['body'] ?? ''), 0, 160);
$url = site() . "/$lang/blog/$slug/";
$to = "/$lang/blog/article/?slug=$slug";
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=60');
?><!doctype html><html lang="<?= $lang ?>"><head><meta charset="utf-8"><title><?= e($title) ?> | CMCI Bertoua</title>
<meta name="description" content="<?= e($text) ?>"><link rel="canonical" href="<?= e($url) ?>">
<meta property="og:type" content="article"><meta property="og:site_name" content="CMCI Bertoua"><meta property="og:url" content="<?= e($url) ?>">
<meta property="og:title" content="<?= e($title) ?>"><meta property="og:description" content="<?= e($text) ?>"><meta property="og:image" content="<?= e(absolute($p['image_url'] ?? null)) ?>">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace(<?= json_encode($to) ?>)</script><noscript><meta http-equiv="refresh" content="0;url=<?= e($to) ?>"></noscript></head>
<body><a href="<?= e($to) ?>"><?= e($title) ?></a></body></html>
