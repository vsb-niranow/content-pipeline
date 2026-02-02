import { MODEL_TYPES } from './constants';
import { 
    CanvasModel, ClockFaceModel, RulerViewModel, NumberLineModel, 
    GridModel, GeometryShapeModel, FractionModel
} from './SchematicModels';
import { ManipulativeWrapper } from './ManipulativeWrapper';
import { TenFrameModel } from './TenFrameModel'; // <--- 1. IMPORT THIS
import { BarGraphModel, LinePlotModel, HundredsChartModel, TallyChartModel, PictureGraphModel } from './ChartModels';

export const RENDERER_REGISTRY = {
  [MODEL_TYPES.CANVAS]: CanvasModel,
  [MODEL_TYPES.CLOCK_FACE]: ClockFaceModel,
  [MODEL_TYPES.RULER_VIEW]: RulerViewModel,
  [MODEL_TYPES.NUMBER_LINE]: NumberLineModel,
  [MODEL_TYPES.GRID_MODEL]: GridModel,
  [MODEL_TYPES.GEOMETRY_SHAPE]: GeometryShapeModel,
  [MODEL_TYPES.FRACTION_MODEL]: FractionModel,
  
  [MODEL_TYPES.SCATTER]: ManipulativeWrapper,
  [MODEL_TYPES.GRID_LAYOUT]: ManipulativeWrapper,
  [MODEL_TYPES.TEN_FRAME]: TenFrameModel,
  [MODEL_TYPES.PLACE_VALUE_MAT]: ManipulativeWrapper,

  [MODEL_TYPES.BAR_GRAPH]: BarGraphModel,
  [MODEL_TYPES.LINE_PLOT]: LinePlotModel,
  [MODEL_TYPES.HUNDREDS_CHART]: HundredsChartModel,
  [MODEL_TYPES.TALLY_CHART]: TallyChartModel,
  [MODEL_TYPES.PICTURE_GRAPH]: PictureGraphModel,

};