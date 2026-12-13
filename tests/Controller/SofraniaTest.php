<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class SofraniaTest extends WebTestCase
{
    private const DISHES = [
        'Couscous tunisien', 'Lablabi', 'Ojja', 'Kafteji', "Brik à l'œuf", 'Mloukhia', 'Makrouna',
        'Marqa Jelbana', 'Mosli', 'Tajine tunisien', 'Rouz Jerbi', 'Makroudh', 'Bambalouni', 'Kaak Warka', 'Assida Zgougou',
    ];

    public function testHomeRendersEveryDishWithItsPhoto(): void
    {
        $client = static::createClient();
        $crawler = $client->request('GET', '/');
        self::assertResponseIsSuccessful();
        self::assertSelectorExists('canvas#scene');

        $names = $crawler->filter('[data-dish-name]')->each(fn ($n) => $n->text());
        foreach (self::DISHES as $dish) {
            self::assertContains($dish, $names, "Missing $dish");
        }
        $root = \dirname(__DIR__, 2).'/public/';
        $crawler->filter('img[data-dish-photo]')->each(function ($img) use ($root) {
            $src = ltrim(parse_url($img->attr('src'), \PHP_URL_PATH), '/');
            self::assertFileExists($root.$src);
        });
        self::assertCount(15, $crawler->filter('.dish-chapter img[data-dish-photo]'));
    }

    public function testApiListsAndFilters(): void
    {
        $client = static::createClient();
        $client->request('GET', '/api/dishes');
        $all = json_decode($client->getResponse()->getContent(), true)['dishes'];
        self::assertCount(15, $all);

        $client->request('GET', '/api/dishes?course=dessert');
        self::assertCount(4, json_decode($client->getResponse()->getContent(), true)['dishes']);

        $client->request('GET', '/api/dishes/ojja');
        self::assertSame('عجة', json_decode($client->getResponse()->getContent(), true)['dish']['arabic']);

        $client->request('GET', '/api/dishes/pizza');
        self::assertResponseStatusCodeSame(404);
        $client->request('GET', '/dish/lablabi');
        self::assertResponseIsSuccessful();
    }

    public function testReservationValidation(): void
    {
        $client = static::createClient();
        $client->request('POST', '/api/reservations', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode(['name' => '', 'guests' => 40]));
        self::assertResponseStatusCodeSame(422);
        $errors = json_decode($client->getResponse()->getContent(), true)['errors'];
        self::assertArrayHasKey('name', $errors);
        self::assertArrayHasKey('guests', $errors);

        $client->request('POST', '/api/reservations', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'name' => 'Test Guest', 'guests' => 2, 'date' => (new \DateTimeImmutable('+3 days'))->format('Y-m-d'),
            'time' => '20:30', 'dishes' => ['couscous', 'makroudh'],
        ]));
        self::assertResponseStatusCodeSame(201);
        self::assertStringStartsWith('SOF-', json_decode($client->getResponse()->getContent(), true)['reservation']['ref']);
    }
}
