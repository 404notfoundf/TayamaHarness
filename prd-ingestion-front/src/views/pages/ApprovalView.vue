<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  listGates,
  createGate,
  updateGate,
  deleteGate,
  listTasks,
  approveTask,
  rejectTask,
  requestApproval,
} from '@/services/approval'
import type { ApprovalGate, ApprovalTask } from '@/models/approval'

const loading = ref(false)
const error = ref('')
const gates = ref<ApprovalGate[]>([])
const tasks = ref<ApprovalTask[]>([])
const taskFilter = ref('')
const showForm = ref(false)

// 门禁表单
const gateForm = ref({
  name: '',
  description: '',
  targetType: 'change' as 'change' | 'ingestion',
  triggerStage: 'approved',
  requiredRole: 'owner',
  enabled: true,
  sortOrder: 1,
})
const editingGate = ref<ApprovalGate | null>(null)
const saving = ref(false)

// 审批动作
const actingTask = ref<ApprovalTask | null>(null)
const actionComment = ref('')
const acting = ref(false)

const statusLabel: Record<string, string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  cancelled: '已取消',
}

const PRD_STAGES = ['drafting', 'reviewing', 'approved', 'completed'] as const

const stageLabel: Record<string, string> = {
  drafting: '起草',
  reviewing: '评审',
  approved: '已批准',
  coding: '编码',
  testing: '测试',
  verifying: '验证',
  completed: '完成',
}

function normalizeStage(stage: string) {
  return (PRD_STAGES as readonly string[]).includes(stage) ? stage : 'approved'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    gates.value = await listGates()
    tasks.value = await listTasks(taskFilter.value || undefined)
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

async function changeFilter() {
  await load()
}

function openCreate() {
  editingGate.value = null
  gateForm.value = {
    name: '',
    description: '',
    targetType: 'change',
    triggerStage: 'approved',
    requiredRole: 'owner',
    enabled: true,
    sortOrder: gates.value.length + 1,
  }
  showForm.value = true
}

function openEdit(g: ApprovalGate) {
  editingGate.value = g
  gateForm.value = {
    name: g.name,
    description: g.description ?? '',
    targetType: g.targetType,
    triggerStage: normalizeStage(g.triggerStage),
    requiredRole: g.requiredRole,
    enabled: g.enabled ?? true,
    sortOrder: g.sortOrder,
  }
  showForm.value = true
}

async function saveGate() {
  saving.value = true
  error.value = ''
  try {
    const payload: Record<string, unknown> = { ...gateForm.value }
    if (editingGate.value) {
      await updateGate(editingGate.value.gateId, payload)
    } else {
      await createGate(payload)
    }
    showForm.value = false
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '保存失败'
  } finally {
    saving.value = false
  }
}

async function toggleGate(g: ApprovalGate) {
  try {
    await updateGate(g.gateId, {
      name: g.name,
      targetType: g.targetType,
      triggerStage: g.triggerStage,
      requiredRole: g.requiredRole,
      enabled: !g.enabled,
      sortOrder: g.sortOrder,
    })
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '操作失败'
  }
}

async function removeGate(g: ApprovalGate) {
  if (!window.confirm(`确定停用门禁「${g.name}」？`)) return
  try {
    await deleteGate(g.gateId)
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '操作失败'
  }
}

async function openAct(task: ApprovalTask) {
  actingTask.value = task
  actionComment.value = ''
}

async function act(approve: boolean) {
  if (!actingTask.value) return
  acting.value = true
  error.value = ''
  try {
    const payload = actionComment.value ? { comment: actionComment.value } : {}
    if (approve) {
      await approveTask(actingTask.value.approvalId, payload)
    } else {
      await rejectTask(actingTask.value.approvalId, payload)
    }
    actingTask.value = null
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '操作失败'
  } finally {
    acting.value = false
  }
}

async function requestTask(g: ApprovalGate) {
  const targetId = window.prompt(`为「${g.name}」发起审批，请输入目标 Change ID：`)
  if (!targetId) return
  try {
    await requestApproval({ gateId: g.gateId, targetType: g.targetType, targetId })
    await load()
  } catch (e) {
    error.value = e instanceof Error ? e.message : '发起失败'
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h2>审批门禁</h2>
      <button class="btn primary" :disabled="loading" @click="load">刷新</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading" class="muted">加载中…</p>

    <!-- 门禁配置 -->
    <div class="section">
      <div class="section-header">
        <h3>门禁介入点配置</h3>
        <button class="btn" @click="openCreate">＋ 新增门禁</button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>名称</th>
            <th>触发阶段</th>
            <th>所需角色</th>
            <th>作用对象</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="g in gates" :key="g.gateId">
            <td>
              <strong>{{ g.name }}</strong>
              <div class="desc">{{ g.description }}</div>
            </td>
            <td>{{ stageLabel[g.triggerStage] ?? g.triggerStage }}</td>
            <td>{{ g.requiredRole }}</td>
            <td>{{ g.targetType }}</td>
            <td>
              <span :class="g.enabled !== false ? 'ok' : 'off'">
                {{ g.enabled !== false ? '启用' : '停用' }}
              </span>
            </td>
            <td>
              <button class="btn" @click="openEdit(g)">编辑</button>
              <button class="btn" @click="toggleGate(g)">{{ g.enabled !== false ? '停用' : '启用' }}</button>
              <button class="btn" @click="requestTask(g)">发起审批</button>
              <button class="btn danger" @click="removeGate(g)">删除</button>
            </td>
          </tr>
          <tr v-if="!gates.length">
            <td colspan="6" class="empty">暂无门禁配置</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 审批任务 -->
    <div class="section">
      <div class="section-header">
        <h3>审批任务</h3>
        <select v-model="taskFilter" class="select" @change="changeFilter">
          <option value="">全部状态</option>
          <option value="pending">待审批</option>
          <option value="approved">已通过</option>
          <option value="rejected">已驳回</option>
        </select>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>标题</th>
            <th>门禁</th>
            <th>目标</th>
            <th>状态</th>
            <th>发起人</th>
            <th>发起时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in tasks" :key="t.approvalId">
            <td>{{ t.title }}</td>
            <td>{{ t.gateName ?? t.gateId }}</td>
            <td>{{ t.targetType }}:{{ t.targetId }}</td>
            <td>
              <span :class="'status-' + t.status">{{ statusLabel[t.status] ?? t.status }}</span>
            </td>
            <td>{{ t.requestedBy ?? '-' }}</td>
            <td>{{ t.requestedAt }}</td>
            <td>
              <button v-if="t.status === 'pending'" class="btn" @click="openAct(t)">处理</button>
            </td>
          </tr>
          <tr v-if="!tasks.length">
            <td colspan="7" class="empty">暂无审批任务</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 门禁编辑抽屉 -->
    <div v-if="showForm" class="drawer-mask" @click.self="showForm = false">
      <div class="drawer">
        <div class="drawer-header">
          <h3>{{ editingGate ? '编辑门禁' : '新增门禁' }}</h3>
          <button class="btn" @click="showForm = false">✕ 关闭</button>
        </div>

        <div class="form-field">
          <label>名称 *</label>
          <input v-model="gateForm.name" placeholder="如：发版审批" />
        </div>
        <div class="form-field">
          <label>描述</label>
          <textarea v-model="gateForm.description" rows="2" placeholder="说明审批触发条件" />
        </div>
        <div class="form-field">
          <label>触发阶段 *</label>
          <select v-model="gateForm.triggerStage" class="select">
            <option value="drafting">起草</option>
            <option value="reviewing">评审</option>
            <option value="approved">已批准</option>
            <option value="completed">完成</option>
          </select>
        </div>
        <div class="form-field">
          <label>所需角色 *</label>
          <select v-model="gateForm.requiredRole" class="select">
            <option value="owner">owner（负责人）</option>
            <option value="maintainer">maintainer（维护者）</option>
            <option value="admin">admin（管理员）</option>
          </select>
        </div>
        <div class="form-field">
          <label>作用对象</label>
          <select v-model="gateForm.targetType" class="select">
            <option value="change">change（变更）</option>
            <option value="ingestion">ingestion（导入）</option>
          </select>
        </div>

        <div class="drawer-actions">
          <button class="btn" :disabled="saving" @click="showForm = false">取消</button>
          <button class="btn primary" :disabled="saving || !gateForm.name" @click="saveGate">保存</button>
        </div>
      </div>
    </div>

    <!-- 审批动作抽屉 -->
    <div v-if="actingTask" class="drawer-mask" @click.self="actingTask = null">
      <div class="drawer">
        <div class="drawer-header">
          <h3>{{ actingTask.title }}</h3>
          <button class="btn" @click="actingTask = null">✕ 关闭</button>
        </div>
        <p class="muted">门禁：{{ actingTask.gateName ?? actingTask.gateId }} · 所需角色：{{ actingTask.requiredRole }}</p>
        <div class="form-field">
          <label>审批意见</label>
          <textarea v-model="actionComment" rows="3" placeholder="填写审批意见（可选）" />
        </div>
        <div class="drawer-actions">
          <button class="btn" :disabled="acting" @click="act(false)">驳回</button>
          <button class="btn primary" :disabled="acting" @click="act(true)">通过</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.section { margin-bottom: 24px; }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.table { width: 100%; border-collapse: collapse; background: #fff; }
.table th, .table td { border: 1px solid #eee; padding: 8px 10px; text-align: left; font-size: 13px; }
.table th { background: #f8fafc; }
.empty { color: #94a3b8; text-align: center; }
.error { color: #dc2626; }
.muted { color: #94a3b8; }
.desc { color: #64748b; font-size: 12px; }
.btn { padding: 5px 10px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; cursor: pointer; font-size: 13px; margin-right: 4px; }
.btn.primary { background: #2563eb; color: #fff; border-color: #2563eb; }
.btn.danger { color: #dc2626; border-color: #fecaca; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ok { color: #16a34a; }
.off { color: #94a3b8; }
.status-pending { color: #d97706; font-weight: 600; }
.status-approved { color: #16a34a; font-weight: 600; }
.status-rejected { color: #dc2626; font-weight: 600; }
.select { padding: 5px 8px; border: 1px solid #cbd5e1; border-radius: 6px; }
.drawer-mask { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.35); display: flex; justify-content: flex-end; z-index: 50; }
.drawer { width: 440px; max-width: 95vw; background: #fff; height: 100%; overflow-y: auto; padding: 16px; }
.drawer-header { display: flex; align-items: center; justify-content: space-between; }
.form-field { margin: 10px 0; }
.form-field label { display: block; font-size: 13px; margin-bottom: 4px; }
.form-field input, .form-field textarea, .form-field select { width: 100%; box-sizing: border-box; }
.drawer-actions { display: flex; gap: 8px; margin-top: 12px; }
</style>
