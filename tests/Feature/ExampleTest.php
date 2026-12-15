<?php

it('redirects unauthenticated visitors from dashboard to login', function () {
    $response = $this->get('/');

    $response->assertRedirect('/login');
});
