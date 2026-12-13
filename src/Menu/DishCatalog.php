<?php

declare(strict_types=1);

namespace App\Menu;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Read-only menu loaded from data/dishes.json: the single source for the page,
 * the JSON API and the 3D scene (vessel, food shape, photo crop).
 */
final class DishCatalog
{
    /** @var list<array<string, mixed>>|null */
    private ?array $dishes = null;

    public function __construct(
        #[Autowire('%kernel.project_dir%/data/dishes.json')]
        private readonly string $file,
    ) {
    }

    /** @return list<array<string, mixed>> */
    public function all(): array
    {
        if (null === $this->dishes) {
            $json = json_decode((string) file_get_contents($this->file), true, 512, \JSON_THROW_ON_ERROR);
            $this->dishes = array_values($json['dishes'] ?? []);
        }

        return $this->dishes;
    }

    /** @return array<string, mixed>|null */
    public function find(string $slug): ?array
    {
        foreach ($this->all() as $dish) {
            if ($dish['slug'] === $slug) {
                return $dish;
            }
        }

        return null;
    }

    /** @return list<array<string, mixed>> */
    public function byCourse(string $course): array
    {
        return array_values(array_filter($this->all(), static fn (array $d): bool => 0 === strcasecmp($d['course'], $course)));
    }
}
