<?php

declare(strict_types=1);

namespace App\Menu;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Validates table requests and appends them to a JSON file under var/.
 * Deliberately simple: no database is needed to run the project.
 */
final class ReservationBook
{
    public function __construct(
        #[Autowire('%kernel.project_dir%/var/reservations.json')]
        private readonly string $file,
        private readonly DishCatalog $catalog,
    ) {
    }

    /**
     * @param array<string, mixed> $input
     *
     * @return array<string, string> field => message (empty when valid)
     */
    public function validate(array $input): array
    {
        $errors = [];
        $name = trim((string) ($input['name'] ?? ''));
        if (mb_strlen($name) < 2 || mb_strlen($name) > 60) {
            $errors['name'] = 'Please tell us your name.';
        }
        $guests = filter_var($input['guests'] ?? null, \FILTER_VALIDATE_INT);
        if (false === $guests || $guests < 1 || $guests > 12) {
            $errors['guests'] = 'Between 1 and 12 guests.';
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', (string) ($input['date'] ?? ''));
        if (!$date || $date < new \DateTimeImmutable('today')) {
            $errors['date'] = 'Pick a date from today on.';
        }
        if (!\in_array($input['time'] ?? '', ['12:30', '13:30', '19:30', '20:30', '21:30'], true)) {
            $errors['time'] = 'Pick one of our seatings.';
        }
        foreach ((array) ($input['dishes'] ?? []) as $slug) {
            if (!\is_string($slug) || null === $this->catalog->find($slug)) {
                $errors['dishes'] = 'Unknown dish in your pre-order.';
                break;
            }
        }

        return $errors;
    }

    /**
     * @param array<string, mixed> $input
     *
     * @return array<string, mixed>
     */
    public function book(array $input): array
    {
        $entry = [
            'ref' => 'SOF-'.strtoupper(substr(bin2hex(random_bytes(4)), 0, 6)),
            'name' => trim((string) $input['name']),
            'guests' => (int) $input['guests'],
            'date' => (string) $input['date'],
            'time' => (string) $input['time'],
            'dishes' => array_values(array_map('strval', (array) ($input['dishes'] ?? []))),
            'createdAt' => (new \DateTimeImmutable())->format(\DATE_ATOM),
        ];

        $all = is_file($this->file) ? (json_decode((string) file_get_contents($this->file), true) ?: []) : [];
        $all[] = $entry;
        @mkdir(\dirname($this->file), 0777, true);
        file_put_contents($this->file, json_encode($all, \JSON_PRETTY_PRINT | \JSON_UNESCAPED_UNICODE), \LOCK_EX);

        return $entry;
    }
}
