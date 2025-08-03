import React, { useState } from 'react';
import { User, Mail, Phone, Calendar, MapPin, Edit, Save, X, FileText, TrendingUp, Award, Clock } from 'lucide-react';

const Profile: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [userInfo, setUserInfo] = useState({
    name: '张同学',
    email: 'zhang@example.com',
    phone: '+86 138 0013 8000',
    birthDate: '1998-05-15',
    location: '北京市',
    targetCountry: '美国',
    targetMajor: '计算机科学',
    currentEducation: '本科大四',
    gpa: '3.8',
    toefl: '108',
    gre: '325'
  });

  const [editForm, setEditForm] = useState(userInfo);

  const applications = [
    {
      id: '1',
      university: '哈佛大学',
      major: '计算机科学',
      degree: '硕士',
      status: 'pending',
      submittedAt: '2024-01-15',
      deadline: '2024-02-01'
    },
    {
      id: '2',
      university: 'MIT',
      major: '计算机科学',
      degree: '硕士',
      status: 'accepted',
      submittedAt: '2024-01-10',
      deadline: '2024-01-31'
    },
    {
      id: '3',
      university: '斯坦福大学',
      major: '计算机科学',
      degree: '硕士',
      status: 'rejected',
      submittedAt: '2024-01-08',
      deadline: '2024-01-30'
    }
  ];

  const documents = [
    { name: '个人陈述', status: 'completed', updatedAt: '2024-01-20' },
    { name: '推荐信1', status: 'pending', updatedAt: '2024-01-18' },
    { name: '推荐信2', status: 'completed', updatedAt: '2024-01-19' },
    { name: '成绩单', status: 'completed', updatedAt: '2024-01-15' },
    { name: '语言成绩', status: 'completed', updatedAt: '2024-01-12' }
  ];

  const handleEdit = () => {
    setIsEditing(true);
    setEditForm(userInfo);
  };

  const handleSave = () => {
    setUserInfo(editForm);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditForm(userInfo);
    setIsEditing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'accepted':
        return '已录取';
      case 'rejected':
        return '已拒绝';
      case 'pending':
        return '审核中';
      case 'completed':
        return '已完成';
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-xl">
                {userInfo.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{userInfo.name}</h1>
                <p className="text-gray-600">{userInfo.currentEducation}</p>
              </div>
            </div>
            {!isEditing ? (
              <button
                onClick={handleEdit}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit className="w-4 h-4" />
                编辑资料
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  保存
                </button>
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Personal Info */}
          <div className="lg:col-span-1 space-y-6">
            {/* Personal Information */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">个人信息</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  {isEditing ? (
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <span className="text-gray-600">{userInfo.email}</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  {isEditing ? (
                    <input
                      type="tel"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <span className="text-gray-600">{userInfo.phone}</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  {isEditing ? (
                    <input
                      type="date"
                      value={editForm.birthDate}
                      onChange={(e) => setEditForm({...editForm, birthDate: e.target.value})}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <span className="text-gray-600">{userInfo.birthDate}</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  {isEditing ? (
                    <input
                      type="text"
                      value={editForm.location}
                      onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <span className="text-gray-600">{userInfo.location}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Academic Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">学术信息</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">目标国家</label>
                  {isEditing ? (
                    <select
                      value={editForm.targetCountry}
                      onChange={(e) => setEditForm({...editForm, targetCountry: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="美国">美国</option>
                      <option value="英国">英国</option>
                      <option value="加拿大">加拿大</option>
                      <option value="澳洲">澳洲</option>
                    </select>
                  ) : (
                    <span className="text-gray-600">{userInfo.targetCountry}</span>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">目标专业</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editForm.targetMajor}
                      onChange={(e) => setEditForm({...editForm, targetMajor: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <span className="text-gray-600">{userInfo.targetMajor}</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">GPA</label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.gpa}
                        onChange={(e) => setEditForm({...editForm, gpa: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    ) : (
                      <span className="text-gray-600">{userInfo.gpa}</span>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">TOEFL</label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.toefl}
                        onChange={(e) => setEditForm({...editForm, toefl: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    ) : (
                      <span className="text-gray-600">{userInfo.toefl}</span>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">GRE</label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editForm.gre}
                        onChange={(e) => setEditForm({...editForm, gre: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    ) : (
                      <span className="text-gray-600">{userInfo.gre}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Applications and Documents */}
          <div className="lg:col-span-2 space-y-6">
            {/* Application Status */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">申请状态</h2>
              <div className="space-y-4">
                {applications.map((app) => (
                  <div key={app.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{app.university}</h3>
                        <p className="text-sm text-gray-600">{app.major} - {app.degree}</p>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                        {getStatusLabel(app.status)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>提交时间: {app.submittedAt}</span>
                      <span>截止时间: {app.deadline}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Documents */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">申请材料</h2>
              <div className="space-y-3">
                {documents.map((doc, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-gray-400" />
                      <div>
                        <span className="font-medium text-gray-900">{doc.name}</span>
                        <p className="text-sm text-gray-500">更新时间: {doc.updatedAt}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(doc.status)}`}>
                      {getStatusLabel(doc.status)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6 text-center">
                <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">3</div>
                <div className="text-sm text-gray-600">申请学校</div>
              </div>
              <div className="bg-white rounded-lg shadow-sm p-6 text-center">
                <Award className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">1</div>
                <div className="text-sm text-gray-600">录取通知</div>
              </div>
              <div className="bg-white rounded-lg shadow-sm p-6 text-center">
                <Clock className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">1</div>
                <div className="text-sm text-gray-600">待审核</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;