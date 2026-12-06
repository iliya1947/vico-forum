import { maxTaskSteps } from "./write-tool-contract";

/** UTF-8 serialized JSON ceilings for retained read results and artifacts. */
export const readResultByteLimit = 65536;
export const readArtifactByteLimit = 262144;
export const preparedTargetByteLimit = 52000;
// A page bounds one target, not the immutable manifest. Account for every
// allowed target plus the fixed manifest envelope and array delimiters.
export const preparedTaskArtifactByteLimit = maxTaskSteps * preparedTargetByteLimit + 4096;
