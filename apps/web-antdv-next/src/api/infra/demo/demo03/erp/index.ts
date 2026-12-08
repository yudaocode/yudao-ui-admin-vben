import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 学生分页 Request VO */
export interface Demo03StudentErpPageReqVO extends PageParam {
  name?: string; // 名字
  sex?: number; // 性别
  description?: string; // 简介
  createTime?: string[]; // 创建时间
}

/** 学生新增/修改 Request VO */
export interface Demo03StudentErpSaveReqVO {
  id?: number; // 编号
  name: string; // 名字
  sex: number; // 性别
  birthday: number | string; // 出生日期
  description: string; // 简介
}

/** 学生 Response VO */
export interface Demo03StudentErpRespVO {
  id: number; // 编号
  name: string; // 名字
  sex: number; // 性别
  birthday: number | string; // 出生日期
  description: string; // 简介
  createTime: Date; // 创建时间
}

/** 学生课程（后端直接使用 Demo03CourseDO） */
export interface Demo03Course {
  id?: number; // 编号
  studentId?: number; // 学生编号
  name?: string; // 名字
  score?: number; // 分数
}

/** 学生班级（后端直接使用 Demo03GradeDO） */
export interface Demo03Grade {
  id?: number; // 编号
  studentId?: number; // 学生编号
  name?: string; // 名字
  teacher?: string; // 班主任
}

/** 查询学生分页 */
export function getDemo03StudentPage(params: Demo03StudentErpPageReqVO) {
  return requestClient.get<PageResult<Demo03StudentErpRespVO>>(
    '/infra/demo03-student-erp/page',
    { params },
  );
}

/** 查询学生详情 */
export function getDemo03Student(id: number) {
  return requestClient.get<Demo03StudentErpRespVO>(
    `/infra/demo03-student-erp/get?id=${id}`,
  );
}

/** 新增学生 */
export function createDemo03Student(data: Demo03StudentErpSaveReqVO) {
  return requestClient.post<number>('/infra/demo03-student-erp/create', data);
}

/** 修改学生 */
export function updateDemo03Student(data: Demo03StudentErpSaveReqVO) {
  return requestClient.put<boolean>('/infra/demo03-student-erp/update', data);
}

/** 删除学生 */
export function deleteDemo03Student(id: number) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-erp/delete?id=${id}`,
  );
}

/** 批量删除学生 */
export function deleteDemo03StudentList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-erp/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出学生 */
export function exportDemo03Student(params: Demo03StudentErpPageReqVO) {
  return requestClient.download('/infra/demo03-student-erp/export-excel', {
    params,
  });
}

// ==================== 子表（学生课程） ====================

/** 获得学生课程分页 */
export function getDemo03CoursePage(
  params: PageParam & { studentId: number },
) {
  return requestClient.get<PageResult<Demo03Course>>(
    '/infra/demo03-student-erp/demo03-course/page',
    { params },
  );
}

/** 新增学生课程 */
export function createDemo03Course(data: Demo03Course) {
  return requestClient.post<number>(
    '/infra/demo03-student-erp/demo03-course/create',
    data,
  );
}

/** 修改学生课程 */
export function updateDemo03Course(data: Demo03Course) {
  return requestClient.put<boolean>(
    '/infra/demo03-student-erp/demo03-course/update',
    data,
  );
}

/** 删除学生课程 */
export function deleteDemo03Course(id: number) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-erp/demo03-course/delete?id=${id}`,
  );
}

/** 批量删除学生课程 */
export function deleteDemo03CourseList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-erp/demo03-course/delete-list?ids=${ids.join(',')}`,
  );
}

/** 获得学生课程 */
export function getDemo03Course(id: number) {
  return requestClient.get<Demo03Course>(
    `/infra/demo03-student-erp/demo03-course/get?id=${id}`,
  );
}

// ==================== 子表（学生班级） ====================

/** 获得学生班级分页 */
export function getDemo03GradePage(
  params: PageParam & { studentId: number },
) {
  return requestClient.get<PageResult<Demo03Grade>>(
    '/infra/demo03-student-erp/demo03-grade/page',
    { params },
  );
}

/** 新增学生班级 */
export function createDemo03Grade(data: Demo03Grade) {
  return requestClient.post<number>(
    '/infra/demo03-student-erp/demo03-grade/create',
    data,
  );
}

/** 修改学生班级 */
export function updateDemo03Grade(data: Demo03Grade) {
  return requestClient.put<boolean>(
    '/infra/demo03-student-erp/demo03-grade/update',
    data,
  );
}

/** 删除学生班级 */
export function deleteDemo03Grade(id: number) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-erp/demo03-grade/delete?id=${id}`,
  );
}

/** 批量删除学生班级 */
export function deleteDemo03GradeList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-erp/demo03-grade/delete-list?ids=${ids.join(',')}`,
  );
}

/** 获得学生班级 */
export function getDemo03Grade(id: number) {
  return requestClient.get<Demo03Grade>(
    `/infra/demo03-student-erp/demo03-grade/get?id=${id}`,
  );
}
