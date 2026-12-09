import io
import json
import unittest
from unittest.mock import patch

from media import youtube_duration


class PublicMetadataTests(unittest.TestCase):
    def setUp(self):
        self.video_id = "practice005"

    def page(self, status, live=False):
        player = {"playabilityStatus":{"status":status}, "videoDetails":{
            "videoId":self.video_id, "lengthSeconds":"19", "isLiveContent":live}}
        return io.BytesIO(("var ytInitialPlayerResponse = " + json.dumps(player) + ";").encode())

    def test_uses_available_public_player_metadata(self):
        with patch("media.urlopen", return_value=self.page("OK")), patch("media.subprocess.check_output") as extract:
            self.assertEqual(youtube_duration(self.video_id),19)
            extract.assert_not_called()

    def test_format_selection_recovers_missing_player_metadata(self):
        finished = json.dumps({"id":self.video_id,"live_status":"was_live","duration":32})
        with patch("media.urlopen", return_value=self.page("LOGIN_REQUIRED")), patch("media.subprocess.check_output",return_value=finished) as extract:
            self.assertEqual(youtube_duration(self.video_id),32)
            self.assertIn("--dump-single-json", extract.call_args.args[0])

    def test_live_and_invalid_metadata_have_no_reported_duration(self):
        with patch("media.urlopen", return_value=self.page("OK",live=True)), patch("media.subprocess.check_output",return_value="null"):
            self.assertIsNone(youtube_duration(self.video_id))
