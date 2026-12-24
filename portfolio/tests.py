from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import FeedPost, LatestProject


class AjaxPostTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.owner = user_model.objects.create_user(
            username="portfolio-owner",
            password="test-password",
            is_staff=True,
        )
        self.client.force_login(self.owner)

    def test_latest_project_ajax_post_saves_without_redirect(self):
        response = self.client.post(
            reverse("portfolio:custom_admin"),
            {
                "name": "Showcase project",
                "description": "Project description",
                "image_url_1": "https://example.com/project.png",
            },
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
            HTTP_ACCEPT="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["detail"], "Latest project showcase updated.")
        showcase = LatestProject.objects.get(pk=1)
        self.assertEqual(showcase.name, "Showcase project")
        self.assertEqual(
            showcase.image_url_1,
            "https://example.com/project.png",
        )

    def test_latest_project_ajax_validation_returns_field_errors(self):
        response = self.client.post(
            reverse("portfolio:custom_admin"),
            {
                "name": "",
                "description": "Project description",
                "image_url_1": "not-a-url",
            },
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
            HTTP_ACCEPT="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["status"], "error")
        self.assertIn("name", response.json()["errors"])
        self.assertIn("image_url_1", response.json()["errors"])

    def test_feed_edit_htmx_post_updates_in_place(self):
        post = FeedPost.objects.create(
            author=self.owner,
            content="Original post",
        )

        response = self.client.post(
            reverse("portfolio:feed_edit", args=[post.pk]),
            {"content": "Updated post", "image_url": ""},
            HTTP_HX_REQUEST="true",
        )

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("HX-Redirect", response)
        self.assertContains(response, "Updated post")
        post.refresh_from_db()
        self.assertEqual(post.content, "Updated post")
