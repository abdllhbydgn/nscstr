<?php
/* NSCSTR yonetici sayfasi. Sifre ozeti ve yedekler public_html DISINDA tutulur. */
header('Cache-Control: no-store'); header('X-Robots-Tag: noindex, nofollow');
session_set_cookie_params(['lifetime'=>0,'path'=>'/admin/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
session_name('nscs_yon'); session_start();
$KOK = dirname(__DIR__); $OZEL = dirname($KOK).'/nscstr_yonetim'; $VERI = $KOK.'/veri';
$SIFRE = "$OZEL/sifre.php"; $KODF = "$OZEL/kurulum-kodu.txt";
if (!is_dir($OZEL)) @mkdir($OZEL, 0700, true);
$kurulu = is_file($SIFRE);
if (!$kurulu && !is_file($KODF)) file_put_contents($KODF, strtoupper(bin2hex(random_bytes(4)))."\n");
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));

function cevap($d, $k=200){ http_response_code($k); header('Content-Type: application/json; charset=utf-8'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function kilit($OZEL, $ekle=false){ $f="$OZEL/deneme.json"; $l=is_file($f)?json_decode(file_get_contents($f),true):[];
  $l=array_values(array_filter((array)$l, function($t){return $t>time()-900;}));
  if($ekle){$l[]=time(); file_put_contents($f, json_encode($l), LOCK_EX);} return count($l)>=5; }

$is = $_POST['is'] ?? ''; $hata = '';
if ($_SERVER['REQUEST_METHOD']==='POST') {
  if (!hash_equals($_SESSION['csrf'], (string)($_POST['csrf'] ?? $_SERVER['HTTP_X_CSRF'] ?? ''))) cevap(['hata'=>'Oturum yenilenmeli, sayfayi yenileyin'], 403);
  if ($is==='kur' && !$kurulu) {
    $s=(string)($_POST['sifre']??'');
    if (kilit($OZEL)) $hata='Çok fazla deneme. 15 dakika sonra tekrar deneyin.';
    elseif (!hash_equals(trim(file_get_contents($KODF)), strtoupper(trim((string)($_POST['kod']??''))))) { kilit($OZEL,true); $hata='Kurulum kodu yanlış.'; }
    elseif (strlen($s)<10 || $s!==($_POST['sifre2']??'')) $hata='Şifre en az 10 karakter olmalı ve iki kutu aynı olmalı.';
    else { file_put_contents($SIFRE, "<?php return ".var_export(password_hash($s, PASSWORD_DEFAULT), true).";\n", LOCK_EX); unlink($KODF);
      session_regenerate_id(true); $_SESSION['yon']=true; header('Location: ./'); exit; }
  } elseif ($is==='gir' && $kurulu) {
    if (kilit($OZEL)) $hata='Çok fazla deneme. 15 dakika sonra tekrar deneyin.';
    elseif (password_verify((string)($_POST['sifre']??''), include $SIFRE)) { session_regenerate_id(true); $_SESSION['yon']=true; header('Location: ./'); exit; }
    else { kilit($OZEL,true); sleep(1); $hata='Şifre yanlış.'; }
  } else {
    if (empty($_SESSION['yon'])) cevap(['hata'=>'Giriş yapılmamış'], 401);
    if ($is==='cik') { $_SESSION=[]; session_destroy(); cevap(['tamam'=>true]); }
    if (!is_dir($VERI)) mkdir($VERI, 0755, true);
    if ($is==='kaydet') {
      $d=json_decode((string)($_POST['veri']??''), true);
      if (!is_array($d) || strlen($_POST['veri'])>600000) cevap(['hata'=>'Veri okunamadı'], 400);
      if (is_file("$VERI/icerik.json")) { copy("$VERI/icerik.json", "$OZEL/yedek-".date('Ymd-His').'.json');
        $y=glob("$OZEL/yedek-*.json"); sort($y); foreach (array_slice($y, 0, -30) as $e) unlink($e); }
      $g="$VERI/icerik.gecici"; file_put_contents($g, json_encode($d, JSON_UNESCAPED_UNICODE), LOCK_EX); chmod($g, 0644);
      rename($g, "$VERI/icerik.json"); cevap(['tamam'=>true]);
    }
    if ($is==='resim') {
      $f=$_FILES['resim']??null;
      if (!$f || $f['error']!==0 || $f['size']>3000000) cevap(['hata'=>'Resim yüklenemedi (en çok 3 MB)'], 400);
      $b=getimagesize($f['tmp_name']); if (!$b || $b[2]!==IMAGETYPE_JPEG) cevap(['hata'=>'Yalnız resim yüklenebilir'], 400);
      if (!is_dir("$VERI/img")) mkdir("$VERI/img", 0755, true);
      $ad='s'.bin2hex(random_bytes(8)).'.jpg';
      if (!move_uploaded_file($f['tmp_name'], "$VERI/img/$ad")) cevap(['hata'=>'Kaydedilemedi'], 500);
      chmod("$VERI/img/$ad", 0644); cevap(['yol'=>"veri/img/$ad"]);
    }
    cevap(['hata'=>'Bilinmeyen işlem'], 400);
  }
}
$giris = !empty($_SESSION['yon']); $c = htmlspecialchars($_SESSION['csrf']);
?><!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>NSCSTR Yönetici</title><link rel="icon" href="../favicon.png"><link rel="stylesheet" href="panel.css"></head><body>
<?php if (!$giris): ?>
<main class="giris"><img src="../nscs-logo.png" alt="NSCS"><h1><?= $kurulu ? 'Yönetici Girişi' : 'İlk kurulum' ?></h1>
<?php if ($hata): ?><p class="hata"><?= htmlspecialchars($hata) ?></p><?php endif; ?>
<form method="post"><input type="hidden" name="csrf" value="<?= $c ?>"><input type="hidden" name="is" value="<?= $kurulu ? 'gir' : 'kur' ?>">
<?php if (!$kurulu): ?><label>Kurulum kodu<input name="kod" required autocomplete="off"></label><?php endif; ?>
<label><?= $kurulu ? 'Şifre' : 'Yeni şifre (en az 10 karakter)' ?><input type="password" name="sifre" required autocomplete="<?= $kurulu ? 'current-password' : 'new-password' ?>"></label>
<?php if (!$kurulu): ?><label>Yeni şifre (tekrar)<input type="password" name="sifre2" required autocomplete="new-password"></label><?php endif; ?>
<button><?= $kurulu ? 'Giriş' : 'Kaydet ve gir' ?></button></form><a href="../">Siteye dön</a></main>
<?php else: ?>
<header><b>NSCSTR Yönetici</b><a href="../" target="_blank">Siteyi aç</a><button id="cik">Çıkış</button></header>
<nav><button data-s="yazi" class="on">Yazılar</button><button data-s="iletisim">İletişim</button><button data-s="sert">Sertifikalar</button><button data-s="ref">Referanslar</button></nav>
<main id="alan"><p>Yükleniyor…</p></main>
<footer><span id="durum"></span><button id="kaydet" disabled>Kaydet</button></footer>
<iframe id="site" hidden></iframe>
<script>var CSRF=<?= json_encode($_SESSION['csrf']) ?>;</script><script src="panel.js"></script>
<?php endif; ?>
</body></html>
