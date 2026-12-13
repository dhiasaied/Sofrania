<?php

declare(strict_types=1);

namespace App\Controller;

use App\Menu\DishCatalog;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

final class PageController extends AbstractController
{
    public function __construct(private readonly DishCatalog $catalog)
    {
    }

    #[Route('/', name: 'home', methods: ['GET'])]
    public function home(): Response
    {
        return $this->renderPage(null);
    }

    /** Deep link: the same experience, opened on one dish. */
    #[Route('/dish/{slug}', name: 'dish', requirements: ['slug' => '[a-z0-9-]+'], methods: ['GET'])]
    public function dish(string $slug): Response
    {
        $dish = $this->catalog->find($slug) ?? throw new NotFoundHttpException('Dish not found.');

        return $this->renderPage($dish);
    }

    /** @param array<string, mixed>|null $dish */
    private function renderPage(?array $dish): Response
    {
        return $this->render('sofrania/index.html.twig', [
            'dishes' => $this->catalog->all(),
            'initialDish' => $dish,
        ]);
    }
}
