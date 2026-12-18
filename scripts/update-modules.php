<?php
// Refreshes the module list (data/modules.json) from the university's module catalogue for the current academic year.
// Usage: php scripts/update-modules.php OUTPUT-FILE
// Silent when it works; on any failure it keeps the old file and prints one [ERROR] line (cron emails the output).
// Written for PHP 7.4 and later: the hosting's PHP version is not known in advance.
declare(strict_types=1);

const SERVICE = 'https://course-module-catalog.port.ac.uk/courseModuleCatalogAPI';
const CAMPUS = 'University of Portsmouth';
const MINIMUM_MODULES = 1000;

// Real on-campus modules only: University of Portsmouth, not distance learning, not the "I" codes (course-structure
// entries such as "U2400PYC | BA (Hons) ... | Year 1 | Term 1"). Each code once, sorted by code.
function moduleList(array $modules): array
{
    $kept = [];
    foreach ($modules as $module) {
        $code = trim((string) ($module['code'] ?? ''));
        $title = trim((string) ($module['name'] ?? ''));
        if ($code === '' || $title === '' || strncmp($code, 'I', 1) === 0) {
            continue;
        }
        if (($module['locationName'] ?? '') !== CAMPUS || ($module['mode'] ?? '') === 'Distance Only') {
            continue;
        }
        $kept[$code] = $title;
    }
    ksort($kept, SORT_STRING);
    $rows = [];
    foreach ($kept as $code => $title) {
        $rows[] = [(string) $code, $title];
    }
    return $rows;
}

function moduleJson(array $rows): string
{
    return json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

function fetchJson(string $path, array $query = []): array
{
    $url = SERVICE . $path . ($query ? '?' . http_build_query($query) : '');
    if (function_exists('curl_init')) {
        $request = curl_init($url);
        curl_setopt_array($request, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_TIMEOUT => 120,
            CURLOPT_FAILONERROR => true,
        ]);
        $body = curl_exec($request);
        $problem = $body === false ? curl_error($request) : '';
    } else {
        $context = stream_context_create(['http' => ['header' => "Accept: application/json\r\n", 'timeout' => 120]]);
        $body = @file_get_contents($url, false, $context);
        $problem = $body === false ? 'the request failed (no curl, and allow_url_fopen may be off)' : '';
    }
    if ($body === false) {
        throw new RuntimeException("cannot reach the catalogue ($path): $problem");
    }
    $answer = json_decode($body, true);
    if (!is_array($answer)) {
        throw new RuntimeException("the catalogue did not answer JSON ($path)");
    }
    return $answer;
}

function main(array $argv): int
{
    if (count($argv) !== 2) {
        fwrite(STDERR, "[ERROR] Usage: php update-modules.php OUTPUT-FILE\n");
        return 2;
    }
    $output = $argv[1];
    try {
        $year = fetchJson('/academicYear/current')['academicYear']['year'] ?? null;
        if (!is_string($year)) {
            throw new RuntimeException('no current academic year in the catalogue answer');
        }
        $modules = [];
        // Every module code holds a digit, so the ten digit searches together return every module.
        foreach (range(0, 9) as $digit) {
            $answer = fetchJson('/modules/', ['academicYear' => $year, 'searchTerm' => (string) $digit, 'moduleLevel' => 'All']);
            if (!isset($answer['modules']) || !is_array($answer['modules'])) {
                throw new RuntimeException("no module list in the answer for \"$digit\"");
            }
            array_push($modules, ...$answer['modules']);
        }
        $rows = moduleList($modules);
        if (count($rows) < MINIMUM_MODULES) {
            throw new RuntimeException(sprintf('only %d modules for %s (at least %d expected)', count($rows), $year, MINIMUM_MODULES));
        }
        // Written beside the old file and renamed over it, so the page never reads half a file.
        $temporary = $output . '.new';
        if (file_put_contents($temporary, moduleJson($rows)) === false || !rename($temporary, $output)) {
            throw new RuntimeException("cannot write $output");
        }
        return 0;
    } catch (Throwable $error) {
        echo '[ERROR] Module list not updated, the old one kept: ' . $error->getMessage() . "\n";
        return 1;
    }
}

if (realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    exit(main($argv));
}
