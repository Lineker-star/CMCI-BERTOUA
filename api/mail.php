<?php
// Sends the site's e-mails: login codes, replies to visitors, notices to the administrators.
// The mailbox password is typed in the admin and kept in a file outside the public folder.
// Every action is authorised by the database; the text of codes and notices is fixed here.
declare(strict_types=1);
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(int $status, array $body): never { http_response_code($status); echo json_encode($body, JSON_UNESCAPED_UNICODE); exit; }
function fail(string $error, int $status = 400): never { out($status, ['ok' => false, 'error' => $error]); }

// ───────────── Settings of the mailbox ─────────────
/** Folders above the public one. Each keeps a copy: the host may clean one of them. */
function store_dirs(): array {
    if ($d = getenv('CMCI_STORE')) return [$d];
    $root = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__)), '/\\');
    $home = function_exists('posix_getpwuid') ? (string) (@posix_getpwuid(posix_geteuid())['dir'] ?? '') : '';
    return array_values(array_unique(array_filter([dirname($root), dirname($root, 2), dirname($root, 3), $home], fn($d) => strlen($d) > 1 && !str_starts_with("$d/", "$root/"))));
}
const FILES = ['.cmci-mail', 'cmci-mail.php']; // the second name is the first version's
const GUARD = "<?php http_response_code(404); exit; ?>\n";
function settings(): ?array {
    $best = null;
    foreach (store_dirs() as $dir) foreach (FILES as $name) {
        $s = @is_file("$dir/$name") ? (string) @file_get_contents("$dir/$name") : '';
        if (str_starts_with($s, GUARD)) $s = substr($s, strlen(GUARD));
        $s = json_decode($s, true);
        if (is_array($s) && isset($s['key']) && ($s['at'] ?? 0) >= ($best['at'] ?? -1)) $best = $s;
    }
    return $best;
}
function save_settings(array $s): bool {
    $saved = 0;
    foreach (store_dirs() as $dir) {
        $tmp = "$dir/.cmci-mail." . bin2hex(random_bytes(4));
        if (@file_put_contents($tmp, json_encode(['at' => time()] + $s)) === false) continue;
        @chmod($tmp, 0600);
        if (@rename($tmp, "$dir/.cmci-mail")) $saved++; else @unlink($tmp);
    }
    return $saved > 0;
}

// ───────────── SMTP ─────────────
class MailError extends Exception {}
/** Opens an encrypted, authenticated connection. */
function smtp_open(array $s) {
    $test = getenv('CMCI_TEST') === '1'; // local tests only: no encryption
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $s['host'], 'SNI_enabled' => true]]);
    $c = @stream_socket_client(($s['port'] === 465 && !$test ? 'ssl://' : 'tcp://') . $s['host'] . ':' . $s['port'], $no, $err, 12, STREAM_CLIENT_CONNECT, $ctx);
    if (!$c) throw new MailError('connect');
    stream_set_timeout($c, 15);
    smtp_read($c, 220, 'connect');
    $me = parse_url(site(), PHP_URL_HOST) ?: 'localhost';
    smtp($c, "EHLO $me", 250, 'connect');
    if ($s['port'] !== 465 && !$test) {
        smtp($c, 'STARTTLS', 220, 'connect');
        if (!@stream_socket_enable_crypto($c, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) throw new MailError('connect');
        smtp($c, "EHLO $me", 250, 'connect');
    }
    smtp($c, 'AUTH LOGIN', 334, 'auth');
    smtp($c, base64_encode($s['user']), 334, 'auth');
    smtp($c, base64_encode($s['pass']), 235, 'auth');
    return $c;
}
function smtp_read($c, int $want, string $error): void {
    do { $l = fgets($c, 1024); if ($l === false) throw new MailError($error); } while (isset($l[3]) && $l[3] === '-');
    if ((int) substr($l, 0, 3) !== $want) { error_log('smtp: ' . trim($l)); throw new MailError($error); }
}
function smtp($c, string $line, int $want, string $error): void { fwrite($c, $line . "\r\n"); smtp_read($c, $want, $error); }
function header_text(string $s): string { return mb_encode_mimeheader(trim(preg_replace('/[\r\n\t]+/', ' ', $s)), 'UTF-8', 'B', "\r\n"); }

function sender_name(string $s): string { $s = str_replace(['"', '\\'], '', $s); return preg_match('/[^\x20-\x7e]/', $s) ? header_text($s) : "\"$s\""; }
function send_mail(array $s, string $to, string $subject, string $html, string $text): void {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) throw new MailError('address');
    $c = smtp_open($s);
    $b = 'b' . bin2hex(random_bytes(12));
    $part = fn(string $type, string $body) => "--$b\r\nContent-Type: $type; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($body));
    $msg = 'Date: ' . date('r') . "\r\nFrom: " . sender_name($s['name']) . " <{$s['from']}>\r\nTo: <$to>\r\nReply-To: <{$s['reply']}>\r\nSubject: " . header_text($subject)
        . "\r\nMessage-ID: <" . bin2hex(random_bytes(16)) . '@' . substr(strrchr($s['from'], '@'), 1) . ">\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary=\"$b\"\r\n\r\n"
        . $part('text/plain', $text) . $part('text/html', $html) . "--$b--";
    smtp($c, "MAIL FROM:<{$s['from']}>", 250, 'sender');
    smtp($c, "RCPT TO:<$to>", 250, 'address');
    smtp($c, 'DATA', 354, 'refused');
    smtp($c, $msg . "\r\n.", 250, 'refused');
    fwrite($c, "QUIT\r\n");
    fclose($c);
}

// ───────────── The church's letterhead ─────────────
function brand(): array {
    [, $rows] = supabase('site_settings?select=slug,value&is_published=eq.true');
    $s = array_column($rows ?: [], 'value', 'slug');
    $color = fn(string $k, string $d) => preg_match('/^#[0-9a-f]{6}$/i', $s[$k] ?? '') ? $s[$k] : $d;
    return ['name' => ($s['site_name'] ?? '') ?: 'CMCI Bertoua', 'tag' => $s['site_tagline'] ?? '', 'address' => $s['address'] ?? '', 'phone' => $s['phone_1'] ?? '',
        'night' => $color('color_dark', '#081733'), 'blue' => $color('color_brand', '#0a4fa3'), 'brick' => $color('color_accent', '#a9452a')];
}
function letter(array $b, string $lang, string $title, string $content, string $foot = ''): string {
    $dir = $lang === 'ar' ? 'rtl' : 'ltr';
    $font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif";
    $small = implode(' &nbsp;|&nbsp; ', array_filter([e($b['address']), $b['phone'] ? '<span dir="ltr">' . e($b['phone']) . '</span>' : '']));
    return '<!doctype html><html lang="' . $lang . '" dir="' . $dir . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>'
        . "<body style=\"margin:0;background:#eef3f9;$font;color:#40506a\"><table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#eef3f9\"><tr><td align=\"center\" style=\"padding:28px 12px\">"
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">'
        . "<tr><td style=\"background:{$b['night']};padding:22px 32px\"><table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\"><tr><td><img src=\"" . site() . '/icon-192.png" width="52" height="52" alt="" style="display:block;border-radius:10px;background:#ffffff"></td>'
        . "<td style=\"padding:0 14px;$font\"><div style=\"color:#ffffff;font-size:19px;font-weight:700\">" . e($b['name']) . '</div><div style="color:#c4d0e2;font-size:14px">' . e($b['tag']) . '</div></td></tr></table></td></tr>'
        . "<tr><td style=\"height:4px;background:{$b['brick']};font-size:0;line-height:0\">&nbsp;</td></tr>"
        . "<tr><td style=\"padding:32px;$font;font-size:16px;line-height:1.65;color:#40506a\"><h1 style=\"margin:0 0 18px;font-size:23px;line-height:1.3;color:#0c1c36\">" . e($title) . "</h1>$content</td></tr>"
        . "<tr><td style=\"padding:20px 32px 28px;border-top:1px solid #d6e0ec;$font;font-size:13px;line-height:1.6;color:#5b6b84\">" . ($foot ? "<p style=\"margin:0 0 8px\">$foot</p>" : '') . "$small<br><a href=\"" . site() . "/$lang/\" style=\"color:{$b['blue']}\">" . e((string) parse_url(site(), PHP_URL_HOST)) . '</a></td></tr></table></td></tr></table></body></html>';
}
function paragraphs(string $s): string {
    $link = fn(string $x) => preg_replace('~https?://[^\s<]+~', '<a href="$0">$0</a>', $x);
    return implode('', array_map(fn($p) => '<p style="margin:0 0 16px">' . nl2br($link(e(trim($p)))) . '</p>', preg_split('/\n\s*\n/', str_replace("\r", '', trim($s)))));
}
const CODE = [
    'fr' => ['Votre code de connexion : {c}', 'Votre code de connexion', 'Entrez ce code pour ouvrir l’administration du site. Il est valable 10 minutes.', 'Vous n’avez pas demandé ce code ? Quelqu’un connaît peut-être votre mot de passe : changez-le.'],
    'en' => ['Your login code: {c}', 'Your login code', 'Enter this code to open the site administration. It is valid for 10 minutes.', 'You did not ask for this code? Someone may know your password: change it.'],
    'es' => ['Su código de acceso: {c}', 'Su código de acceso', 'Introduzca este código para abrir la administración del sitio. Es válido durante 10 minutos.', '¿No ha pedido este código? Es posible que alguien conozca su contraseña: cámbiela.'],
    'ar' => ['رمز الدخول الخاص بك: {c}', 'رمز الدخول الخاص بك', 'أدخل هذا الرمز لفتح إدارة الموقع. الرمز صالح لمدة 10 دقائق.', 'لم تطلب هذا الرمز؟ ربما يعرف شخص ما كلمة مرورك: قم بتغييرها.'],
    'zh' => ['您的登录验证码：{c}', '您的登录验证码', '请输入此验证码以打开网站管理后台，10 分钟内有效。', '不是您本人操作？可能有人知道您的密码，请尽快更改。'],
    'ko' => ['로그인 코드: {c}', '로그인 코드', '사이트 관리 화면을 열려면 이 코드를 입력하세요. 10분 동안 유효합니다.', '코드를 요청하지 않으셨나요? 누군가 비밀번호를 알고 있을 수 있으니 변경해 주세요.'],
];
const QUOTED = ['fr' => 'Votre message', 'en' => 'Your message', 'es' => 'Su mensaje', 'ar' => 'رسالتك', 'zh' => '您的留言', 'ko' => '보내신 메시지'];

// ───────────── Actions ─────────────
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('method', 405);
$raw = file_get_contents('php://input', false, null, 0, 60_000);
$in = json_decode($raw ?: '{}', true);
if (!is_array($in)) fail('invalid');
$token = (string) ($_SERVER['HTTP_X_SESSION'] ?? '');
if ($token !== '' && !preg_match('/^[\w-]+\.[\w-]+\.[\w-]+$/', $token)) fail('session', 401);
$text = fn(string $k, int $max = 200): string => mb_substr(trim(is_string($in[$k] ?? null) ? $in[$k] : ''), 0, $max);
$lang = isset(CODE[$text('lang')]) ? $text('lang') : 'fr';
$s = settings();
$admin = fn(): bool => $token !== '' && supabase('rpc/is_admin', [], $token)[1] === true;
/** Turns a refusal of the database into a word the site can explain. */
$refused = fn(array $r): string => ($r[1]['code'] ?? '') === '54000' ? 'limit' : (($r[1]['message'] ?? '') === 'no address' ? 'address' : 'session');

try {
    switch ($_GET['do'] ?? '') {
        case 'status':
            if (!$admin()) fail('session', 403);
            out(200, ['ok' => true, 'store' => (bool) array_filter(store_dirs(), fn($d) => @is_writable($d)), 'mail' => $s ? array_diff_key($s, ['pass' => 1, 'key' => 1, 'at' => 1]) : null]);

        case 'setup':
            if (!$admin()) fail('session', 403);
            $new = ['host' => strtolower($text('host')), 'port' => (int) ($in['port'] ?? 465), 'user' => $text('user'), 'pass' => $text('pass'), 'from' => $text('from') ?: $text('user'), 'name' => $text('name', 80) ?: 'CMCI Bertoua', 'reply' => $text('reply') ?: $text('from') ?: $text('user')];
            $ports = getenv('CMCI_TEST') === '1' ? [465, 587, (int) getenv('CMCI_TEST_PORT')] : [465, 587];
            if (!preg_match('/^[a-z0-9.-]+$/', $new['host']) || !in_array($new['port'], $ports, true) || !filter_var($new['from'], FILTER_VALIDATE_EMAIL) || !filter_var($new['reply'], FILTER_VALIDATE_EMAIL)) fail('invalid');
            // The stored password is only reused for the very same mailbox.
            if ($new['pass'] === '' && $s && $s['host'] === $new['host'] && $s['user'] === $new['user']) $new['pass'] = $s['pass'];
            if ($new['host'] === 'smtp.gmail.com') $new['pass'] = preg_replace('/[^a-z0-9]+/i', '', $new['pass']);
            if ($new['pass'] === '') fail('auth');
            $c = smtp_open($new); // proves that the mailbox accepts us before anything is saved
            fwrite($c, "QUIT\r\n");
            $new['key'] = $s['key'] ?? bin2hex(random_bytes(32));
            if (!save_settings($new)) fail('store', 500);
            [$status] = supabase('rpc/register_mailer', ['p_key_hash' => hash('sha256', $new['key'])], $token);
            if ($status >= 300) fail('database', 500);
            out(200, ['ok' => true]);

        case 'probe': // temporary: do files outlive a publication? Shows no path and no content.
            $seen = [];
            foreach (store_dirs() as $dir) {
                $f = "$dir/.cmci-probe";
                if (!@is_file($f)) { $new = true; @file_put_contents($f, (string) time()); }
                $seen[] = ['depth' => substr_count($dir, '/'), 'writable' => @is_writable($dir), 'marker' => (int) @file_get_contents($f), 'old' => @is_file("$dir/cmci-mail.php"), 'now' => @is_file("$dir/.cmci-mail"), 'changed' => (int) @filemtime($dir), 'born' => (int) @filectime($dir)];
            }
            out(200, ['time' => time(), 'depth' => substr_count((string) $_SERVER['DOCUMENT_ROOT'], '/'), 'built' => (int) @filemtime(__FILE__), 'dirs' => $seen]);

        case 'code':
            if (!$s) fail('config', 503);
            $r = supabase('rpc/create_login_code', ['p_key' => $s['key']], $token);
            if ($r[0] !== 200) fail($refused($r), 403);
            [$subject, $title, $intro, $warning] = CODE[$lang];
            $b = brand();
            $code = $r[1]['code'];
            $html = letter($b, $lang, $title, '<p style="margin:0 0 20px">' . e($intro) . "</p><p dir=\"ltr\" style=\"margin:0;padding:20px;background:#e4f0fb;border-radius:12px;text-align:center;font-size:38px;font-weight:700;letter-spacing:10px;color:{$b['night']}\">$code</p>", e($warning));
            send_mail($s, $r[1]['email'], str_replace('{c}', $code, $subject), $html, "$title: $code\n\n$intro\n\n$warning\n\n{$b['name']}");
            $m = $r[1]['email'];
            out(200, ['ok' => true, 'to' => mb_substr($m, 0, 2) . '•••' . strrchr($m, '@')]);

        case 'reply':
            if (!$s) fail('config', 503);
            $subject = $text('subject');
            $body = $text('body', 10000);
            if ($subject === '' || $body === '') fail('invalid');
            $r = supabase('rpc/prepare_reply', ['p_key' => $s['key'], 'p_table' => $text('table'), 'p_id' => $text('id'), 'p_subject' => $subject, 'p_body' => $body], $token);
            if ($r[0] !== 200) fail($refused($r), 403);
            $q = (string) ($r[1]['message'] ?? '');
            $quote = $q === '' ? '' : '<div style="margin-top:28px;padding:14px 18px;background:#f5f8fc;border-radius:10px;font-size:14px"><strong style="color:#0c1c36">' . e(QUOTED[$lang]) . '</strong><br>' . nl2br(e($q)) . '</div>';
            $ok = true;
            try { send_mail($s, $r[1]['to'], $subject, letter(brand(), $lang, $subject, paragraphs($body) . $quote), $body . ($q ? "\n\n> " . str_replace("\n", "\n> ", $q) : '')); }
            catch (MailError $x) { $ok = false; $why = $x->getMessage(); }
            supabase('rpc/finish_reply', ['p_key' => $s['key'], 'p_id' => $r[1]['id'], 'p_ok' => $ok], $token);
            $ok ? out(200, ['ok' => true]) : fail($why, 502);

        case 'notice': // after a visitor's form: no content, no detail in the answer
            if ($s) {
                [$status, $n] = supabase('rpc/claim_notice', ['p_key' => $s['key']]);
                if ($status === 200 && $n) {
                    $names = ['contact_messages' => 'Messages', 'prayer_requests' => 'Demandes de prière', 'join_requests' => 'Nouveaux venus', 'donations' => 'Dons'];
                    $lines = '';
                    $plain = '';
                    foreach ($names as $k => $label) if (($n['counts'][$k] ?? 0) > 0) { $lines .= '<li>' . e($label) . ' : <strong>' . (int) $n['counts'][$k] . '</strong></li>'; $plain .= "$label : " . (int) $n['counts'][$k] . "\n"; }
                    $b = brand();
                    $html = letter($b, 'fr', 'Nouvelle demande reçue sur le site', "<ul style=\"margin:0 0 24px;padding-inline-start:20px\">$lines</ul><a href=\"" . site() . "/admin/\" style=\"display:inline-block;background:{$b['brick']};color:#ffffff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:8px\">Ouvrir l’administration</a>", 'Le contenu n’est lisible que dans l’administration, par discrétion.');
                    foreach (array_slice(array_filter($n['to'] ?? []), 0, 10) as $to) try { send_mail($s, $to, 'Nouvelle demande reçue sur le site', $html, $plain . site() . '/admin/'); } catch (MailError) {}
                }
            }
            out(200, ['ok' => true]);

        default:
            fail('action', 404);
    }
} catch (MailError $x) {
    fail($x->getMessage(), 502);
}
