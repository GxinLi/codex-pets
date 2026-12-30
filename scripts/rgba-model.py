"""Attach the original alpha planes to RIFE's last compositing operation.
This transforms the ONNX computation graph only. No images are processed here.
"""
import argparse
import hashlib
from pathlib import Path
import onnx
from onnx import TensorProto, helper

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path, help='vs-mlrt rife_v2/rife_v4.26.onnx')
parser.add_argument('destination', type=Path)
args = parser.parse_args()
digest = hashlib.sha256(args.source.read_bytes()).hexdigest()
if digest != 'af25762dfec02a4bbb949decea63988b01fa56c46c0ff9dc66ac8e2f12cbb661':
    parser.error('Expected the v2 ONNX export of RIFE 4.26')
model = onnx.load(args.source)
graph = model.graph
# RGB is composited over a neutral background for estimation. At the final
# sampling step use the original premultiplied RGBA pair. This shares timing
# and occlusion with the matte, without a chroma key or a second inference.
graph.input.append(helper.make_tensor_value_info(
    'plates', TensorProto.FLOAT, [2, 4, 'height', 'width']))
sampler = [op for op in graph.node if op.op_type == 'GridSample'][-1]
sampler.input[0] = 'plates'
graph.output[0].type.tensor_type.shape.dim[1].dim_value = 4
onnx.checker.check_model(model)
args.destination.parent.mkdir(parents=True, exist_ok=True)
onnx.save(model, args.destination)
