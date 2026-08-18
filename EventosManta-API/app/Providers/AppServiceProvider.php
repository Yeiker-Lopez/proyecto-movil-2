<?php

namespace App\Providers;

use App\Models\Event;
use App\Policies\EventPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Se registra a mano y no por descubrimiento: el modelo vive en
        // App\Models y la politica en App\Policies, que es la convencion, pero
        // dejarlo explicito evita sorpresas si se mueve alguno.
        Gate::policy(Event::class, EventPolicy::class);
    }
}
