<?php
// Tests for the module-list updater's filter. Run: npm run test:php (needs PHP 7.4 or later).
declare(strict_types=1);

require __DIR__ . '/../scripts/update-modules.php';

$failures = 0;

function check(string $name, bool $ok): void
{
    global $failures;
    if (!$ok) {
        $failures++;
    }
    echo ($ok ? 'ok' : 'FAIL') . " - $name\n";
}

$campus = 'University of Portsmouth';
$sample = [
    ['code' => 'M40095', 'name' => 'DATA ENGINEERING AND AI', 'locationName' => $campus, 'mode' => 'Mixed Mode'],
    ['code' => 'I00002', 'name' => 'P2493PTC | MSc Risk Crisis | Year 1 | Term 1', 'locationName' => $campus, 'mode' => 'Mixed Mode'],
    ['code' => 'M22389', 'name' => 'ADVANCED DATABASE CONCEPTS (DL)', 'locationName' => $campus, 'mode' => 'Distance Only'],
    ['code' => 'M30001', 'name' => 'ELSEWHERE', 'locationName' => 'UoP London', 'mode' => 'Mixed Mode'],
    ['code' => '5MBBS201', 'name' => 'From Science to Clinical Practice 1', 'locationName' => $campus, 'mode' => null],
    ['code' => 'M21269', 'name' => ' DATABASE PRINCIPLES ', 'locationName' => $campus, 'mode' => 'Contact Only'],
    ['code' => 'M40095', 'name' => 'DATA ENGINEERING AND AI', 'locationName' => $campus, 'mode' => 'Mixed Mode'],
];

check(
    'only on-campus University of Portsmouth modules, no "I" course entries, each code once, sorted by code',
    moduleList($sample) === [
        ['5MBBS201', 'From Science to Clinical Practice 1'],
        ['M21269', 'DATABASE PRINCIPLES'],
        ['M40095', 'DATA ENGINEERING AND AI'],
    ]
);
check('an empty answer gives an empty list', moduleList([]) === []);
check('written as compact JSON, slashes and letters as they are', moduleJson([['M1', 'A/B é']]) === '[["M1","A/B é"]]');

exit($failures ? 1 : 0);
