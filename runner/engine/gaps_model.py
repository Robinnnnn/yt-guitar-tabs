"""GAPS paper network with the author's windowing and onset/offset decoder."""
import os

import numpy as np
from piano_transcription_inference import PianoTranscription
from piano_transcription_inference import config
from piano_transcription_inference.models import Regress_onset_offset_frame_velocity_CRNN
import torch

from gaps_weights import provision


class GuitarTranscription(PianoTranscription):
    def __init__(self):
        # Use the paper's guitar checkpoint instead of the decoder's default piano
        # or pedal weights. Supplying the full strict state also verifies the architecture.
        path = provision()
        torch.set_num_threads(min(4, os.cpu_count() or 1))
        self.frames_per_second = config.frames_per_second
        self.classes_num = config.classes_num
        self.segment_samples = config.sample_rate * 10
        self.batch_size = 1
        self.onset_threshold = self.offset_threshod = 0.3  # upstream attribute spelling
        self.frame_threshold = 0.1
        self.pedal_offset_threshold = 0.2
        self.model = Regress_onset_offset_frame_velocity_CRNN(self.frames_per_second, self.classes_num)
        # The published tarball contains NumPy training metadata in addition to tensors.
        numpy_types = [type(np.dtype(t)) for t in ("int64", "uint32", "float64", "float32", "int32")]
        with torch.serialization.safe_globals([np.core.multiarray._reconstruct, np.dtype, np.ndarray, *numpy_types]):
            checkpoint = torch.load(path, map_location="cpu", weights_only=True)
        self.model.load_state_dict(checkpoint["model"], strict=True)
        self.model.eval()
