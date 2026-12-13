<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Menu\DishCatalog;
use App\Menu\ReservationBook;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api', name: 'api_')]
final class MenuApiController extends AbstractController
{
    public function __construct(
        private readonly DishCatalog $catalog,
        private readonly ReservationBook $book,
    ) {
    }

    #[Route('/dishes', name: 'dishes', methods: ['GET'])]
    public function dishes(Request $request): JsonResponse
    {
        $course = $request->query->getString('course');

        return $this->json(['dishes' => '' === $course ? $this->catalog->all() : $this->catalog->byCourse($course)]);
    }

    #[Route('/dishes/{slug}', name: 'dish', requirements: ['slug' => '[a-z0-9-]+'], methods: ['GET'])]
    public function dish(string $slug): JsonResponse
    {
        $dish = $this->catalog->find($slug);

        return null === $dish
            ? $this->json(['error' => 'Dish not found.'], 404)
            : $this->json(['dish' => $dish]);
    }

    #[Route('/reservations', name: 'reserve', methods: ['POST'])]
    public function reserve(Request $request): JsonResponse
    {
        try {
            $input = $request->toArray();
        } catch (\Throwable) {
            return $this->json(['error' => 'Invalid JSON body.'], 400);
        }

        $errors = $this->book->validate($input);
        if ($errors) {
            return $this->json(['errors' => $errors], 422);
        }

        return $this->json(['reservation' => $this->book->book($input)], 201);
    }
}
