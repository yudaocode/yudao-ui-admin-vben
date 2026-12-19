import { requestClient } from '#/api/request';

/** 员工个人备忘 */
export interface HrmEmployeePersonalNoteCreateReqVO {
  content: string; // 备忘内容
  reminderTime: Date | number; // 提醒时间
}

/** 创建员工个人备忘 */
export function createEmployeePersonalNote(
  data: HrmEmployeePersonalNoteCreateReqVO,
) {
  return requestClient.post<number>('/hrm/employee/personal-note/create', data);
}

/** 删除员工个人备忘 */
export function deleteEmployeePersonalNote(id: number) {
  return requestClient.delete<boolean>('/hrm/employee/personal-note/delete', {
    params: { id },
  });
}
