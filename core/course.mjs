import {Raise} from './raise.mjs'

export class Course {
  constructor({trialGoal=2, workGoal=6, bodyweightOnly=false, createEngine=()=>new Raise()}={}) {
    if (![trialGoal, workGoal].every(n => Number.isSafeInteger(n) && n > 0)) {
      throw new RangeError('课程目标必须为正整数')
    }
    this.bodyweightOnly = bodyweightOnly
    this.createEngine = createEngine
    this.trialGoal = trialGoal
    this.workGoal = workGoal
    this.total = 0
    this.begin('trial')
  }

  begin(stage, weighted=false) {
    if (stage !== 'trial' && stage !== 'work') throw new RangeError('未知课程阶段')
    if (stage === 'work' && weighted && this.bodyweightOnly) throw new RangeError('此动作仅限徒手练习')
    this.stage = stage
    this.goal = stage === 'trial' ? this.trialGoal : this.workGoal
    this.weighted = stage === 'work' && Boolean(weighted)
    this.engine = this.createEngine()
    if (stage === 'trial') this.total = 0
  }

  get kind() { return this.stage === 'trial' ? '试做' : this.weighted ? '哑铃' : '空手' }
  get phase() { return this.engine.phase }
  get count() { return this.engine.count }

  pause() { this.engine.reset() }

  step(frame) {
    if (this.count >= this.goal) return {ignored:true}
    const r = this.engine.step(frame)
    if (r.result) {
      if (r.result.counted) this.total++
      r.done = this.count >= this.goal
    }
    return r
  }
}
