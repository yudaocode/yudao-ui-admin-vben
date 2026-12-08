import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 学生分页 Request VO */
export interface Demo03StudentNormalPageReqVO extends PageParam {
  name?: string; // 名字
  sex?: number; // 性别
  description?: string; // 简介
  createTime?: string[]; // 创建时间
}

/** 学生新增/修改 Request VO */
export interface Demo03StudentNormalSaveReqVO {
  id?: number; // 编号
  name: string; // 名字
  sex: number; // 性别
  birthday: number | string; // 出生日期
  description: string; // 简介
  demo03courses?: Demo03Course[]; // 学生课程列表（提交键名沿用现有写法）
  demo03grade?: Demo03Grade; // 学生班级（提交键名沿用现有写法）
}

/** 学生 Response VO */
export interface Demo03StudentNormalRespVO {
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
export function getDemo03StudentPage(params: Demo03StudentNormalPageReqVO) {
  return requestClient.get<PageResult<Demo03StudentNormalRespVO>>(
    '/infra/demo03-student-normal/page',
    { params },
  );
}

/** 查询学生详情 */
export function getDemo03Student(id: number) {
  return requestClient.get<Demo03StudentNormalRespVO>(
    `/infra/demo03-student-normal/get?id=${id}`,
  );
}

/** 新增学生 */
export function createDemo03Student(data: Demo03StudentNormalSaveReqVO) {
  return requestClient.post<number>(
    '/infra/demo03-student-normal/create',
    data,
  );
}

/** 修改学生 */
export function updateDemo03Student(data: Demo03StudentNormalSaveReqVO) {
  return requestClient.put<boolean>(
    '/infra/demo03-student-normal/update',
    data,
  );
}

/** 删除学生 */
export function deleteDemo03Student(id: number) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-normal/delete?id=${id}`,
  );
}

/** 批量删除学生 */
export function deleteDemo03StudentList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/demo03-student-normal/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出学生 */
export function exportDemo03Student(params: Demo03StudentNormalPageReqVO) {
  return requestClient.download('/infra/demo03-student-normal/export-excel', {
    params,
  });
}

// ==================== 子表（学生课程） ====================

/** 获得学生课程列表 */
export function getDemo03CourseListByStudentId(studentId: number) {
  return requestClient.get<Demo03Course[]>(
    `/infra/demo03-student-normal/demo03-course/list-by-student-id?studentId=${studentId}`,
  );
}

// ==================== 子表（学生班级） ====================

/** 获得学生班级 */
export function getDemo03GradeByStudentId(studentId: number) {
  return requestClient.get<Demo03Grade>(
    `/infra/demo03-student-normal/demo03-grade/get-by-student-id?studentId=${studentId}`,
  );
}
