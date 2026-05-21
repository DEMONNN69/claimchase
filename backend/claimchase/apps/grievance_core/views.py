"""
DRF Views for grievance_core app.
Handles API endpoints for case management and status tracking.
"""

from rest_framework import viewsets, status, filters
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.http import HttpResponse, Http404
from django.utils import timezone
import logging
import requests
import threading

from .models import InsuranceCompany, Case, CaseTimeline, EmailTracking, Document
from .serializers import (
    InsuranceCompanySerializer,
    CaseDetailSerializer,
    CaseListSerializer,
    CaseCreateSerializer,
    CaseTimelineSerializer,
    EmailTrackingSerializer,
    DocumentBriefSerializer,
    CaseStatusResponseSerializer,
)
from .services import CaseService, EmailTrackingService, DocumentService
from .gmail_service import GmailSendService, GmailEncryption

logger = logging.getLogger(__name__)


class InsuranceCompanyViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for Insurance Company model.
    Provides list and retrieve endpoints for insurance companies.
    """
    queryset = InsuranceCompany.objects.filter(is_active=True)
    serializer_class = InsuranceCompanySerializer
    permission_classes = [AllowAny]  # Public access for company list
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'category']
    ordering_fields = ['name', 'category', 'created_at']
    ordering = ['name']
    
    def get_queryset(self):
        """Filter by category if provided."""
        queryset = super().get_queryset()
        category = self.request.query_params.get('category', None)
        if category:
            queryset = queryset.filter(category=category)
        return queryset


class CaseViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Case model.
    Provides full CRUD operations and custom actions for case management.
    """
    
    permission_classes = [IsAuthenticated]
    queryset = Case.objects.all()
    
    def get_queryset(self):
        """Filter cases to show only user's cases (unless admin)."""
        user = self.request.user
        
        # Base queryset with optimized queries
        queryset = Case.objects.select_related(
            'user',
            'insurance_company'
        ).prefetch_related(
            'timeline_events',
            'timeline_events__created_by',
            'emails',
            'emails__created_by',
            'documents',
            'documents__uploaded_by'
        )
        
        if user.is_staff:
            return queryset
        return queryset.filter(user=user)
    
    def get_serializer_class(self):
        """Use different serializers for list, detail, and create views."""
        if self.action == 'retrieve':
            return CaseDetailSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return CaseCreateSerializer
        return CaseListSerializer
    
    def perform_create(self, serializer):
        """Automatically set the user when creating a case."""
        serializer.save(user=self.request.user)
    
    @action(detail=True, methods=['get'])
    def status(self, request, pk=None):
        """
        Get detailed status information for a case.
        
        Returns case status, ombudsman eligibility, and timeline summary.
        Endpoint: GET /api/cases/{id}/status/
        """
        case = self.get_object()
        
        response_data = {
            'case': CaseDetailSerializer(case).data,
            'status_summary': {
                'case_number': case.case_number,
                'current_status': case.status,
                'status_display': case.get_status_display(),
                'priority': case.priority,
                'is_escalated': case.is_escalated_to_ombudsman,
                'ombudsman_eligibility': case.get_ombudsman_status(),
                'days_since_submission': case.get_days_since_submission(),
                'timeline_count': case.timeline_events.count(),
                'document_count': case.documents.count(),
                'email_count': case.emails.count(),
                'last_update': case.updated_at.isoformat(),
            }
        }
        
        serializer = CaseStatusResponseSerializer(response_data)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def check_for_replies(self, request, pk=None):
        """
        Check for email replies related to this case.
        
        Simulates checking an email provider and updates case status if reply found.
        Endpoint: POST /api/cases/{id}/check_for_replies/
        """
        case = self.get_object()
        
        success, message = EmailTrackingService.check_for_replies(case.id)
        
        if success:
            case.refresh_from_db()
            return Response({
                'success': True,
                'message': message,
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def mark_as_sent(self, request, pk=None):
        """
        Mark a case as having email sent (status: 'sent').
        
        Convenience action for transitioning draft cases to 'sent' status.
        Endpoint: POST /api/cases/{id}/mark_as_sent/
        
        Request body (optional):
        {
            "notes": "Email sent to insurance company"
        }
        """
        case = self.get_object()
        notes = request.data.get('notes', 'Email sent')
        
        # Validate current status - only draft can be marked as sent
        if case.status != 'draft':
            return Response({
                'success': False,
                'message': f'Cannot mark as sent - current status is {case.status}. Only draft cases can be marked as sent.',
                'current_status': case.status,
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update status to submitted (which represents "sent")
        success, message = CaseService.update_case_status(case, 'submitted', notes)
        
        case.refresh_from_db()
        
        if success:
            return Response({
                'success': True,
                'message': 'Case marked as sent successfully',
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def timeline(self, request, pk=None):
        """
        Get timeline events for a case.
        
        Returns all status changes and events in chronological order.
        Endpoint: GET /api/cases/{id}/timeline/
        """
        case = self.get_object()
        timeline_events = case.timeline_events.all().order_by('-created_at')
        
        serializer = CaseTimelineSerializer(timeline_events, many=True)
        return Response({
            'case_number': case.case_number,
            'event_count': timeline_events.count(),
            'events': serializer.data,
        })
    
    @action(detail=True, methods=['get'])
    def emails(self, request, pk=None):
        """
        Get email tracking for a case.
        
        Returns all inbound and outbound emails related to the case.
        Endpoint: GET /api/cases/{id}/emails/
        """
        case = self.get_object()
        emails = case.emails.all().order_by('-created_at')
        
        serializer = EmailTrackingSerializer(emails, many=True)
        return Response({
            'case_number': case.case_number,
            'email_count': emails.count(),
            'emails': serializer.data,
        })
    
    @action(detail=True, methods=['get', 'post'], url_path='documents')
    def documents(self, request, pk=None):
        """
        Get or upload documents for a case.
        
        GET /api/cases/{id}/documents/ - List all documents
        POST /api/cases/{id}/documents/ - Upload a new document
        
        POST body (multipart/form-data):
        {
            "file": <file>,
            "document_type": "policy_document",
            "description": "Optional description"
        }
        """
        case = self.get_object()
        
        if request.method == 'POST':
            # Handle file upload
            file = request.FILES.get('file')
            document_type = request.data.get('document_type', 'other')
            description = request.data.get('description', '')
            
            if not file:
                return Response({
                    'success': False,
                    'message': 'No file provided',
                }, status=status.HTTP_400_BAD_REQUEST)
            
            try:
                # Extract text before Cloudinary consumes the file stream
                from .ai_service import extract_text_from_file
                text_content = extract_text_from_file(file)

                # Create document record
                document = Document.objects.create(
                    case=case,
                    uploaded_by=request.user,
                    document_type=document_type,
                    file=file,
                    file_name=file.name,
                    file_size=file.size,
                    file_type=file.content_type,
                    description=description,
                )

                # Add timeline event
                CaseTimeline.objects.create(
                    case=case,
                    event_type='document_uploaded',
                    description=f'Document uploaded: {file.name}',
                    created_by=request.user
                )

                # Generate AI summary in a background thread (non-blocking)
                def _generate_summary(doc_id, fname, dtype, desc, text):
                    try:
                        from .ai_service import generate_document_summary
                        summary = generate_document_summary(fname, dtype, desc, text)
                        if summary:
                            Document.objects.filter(pk=doc_id).update(ai_summary=summary)
                    except Exception as exc:
                        logger.warning("Background AI summary failed for doc %s: %s", doc_id, exc)

                threading.Thread(
                    target=_generate_summary,
                    args=(document.pk, file.name, document_type, description, text_content),
                    daemon=True,
                ).start()

                return Response({
                    'success': True,
                    'message': 'Document uploaded successfully',
                    'document': DocumentBriefSerializer(document).data,
                }, status=status.HTTP_201_CREATED)

            except Exception as e:
                logger.error(f"Error uploading document: {e}")
                return Response({
                    'success': False,
                    'message': f'Failed to upload document: {str(e)}',
                }, status=status.HTTP_400_BAD_REQUEST)
        
        # GET request - list documents
        documents = case.documents.all().order_by('-created_at')
        
        serializer = DocumentBriefSerializer(documents, many=True, context={'request': request})
        return Response({
            'case_number': case.case_number,
            'document_count': documents.count(),
            'verified_count': documents.filter(is_verified=True).count(),
            'documents': serializer.data,
        })
    
    @action(detail=True, methods=['get'], url_path='document-download', permission_classes=[])
    def download_document(self, request, pk=None):
        """
        Proxy endpoint - ONLY accessible from frontend proxy server.
        Validates origin to prevent direct access.
        """
        from django.conf import settings
        
        # SECURITY: Only allow requests from frontend proxy
        origin = request.META.get('HTTP_ORIGIN', '')
        referer = request.META.get('HTTP_REFERER', '')
        allowed = getattr(settings, 'ALLOWED_DOCUMENT_ORIGINS', [])
        
        if not any(origin.startswith(o) or referer.startswith(o) for o in allowed):
            raise Http404("Direct access not allowed")
        
        from claimchase.apps.consumer_disputes.document_access import DocumentAccessToken
        
        # Get temporary access token from query parameter
        temp_token = request.GET.get('access')
        
        if not temp_token:
            raise Http404("Access token required")
        
        # Validate temporary token
        token_data = DocumentAccessToken.validate(temp_token)
        
        if not token_data:
            raise Http404("Invalid or expired access token")
        
        doc_id = token_data['document_id']

        # Verify token is for this document type
        if token_data['document_type'] != 'case':
            raise Http404("Token mismatch")

        try:
            case = Case.objects.get(id=pk)
        except Case.DoesNotExist:
            raise Http404("Case not found")

        # Verify user from token has access
        from claimchase.apps.users.models import CustomUser
        try:
            user = CustomUser.objects.get(id=token_data['user_id'])
        except CustomUser.DoesNotExist:
            raise Http404("User not found")

        if case.user != user and not user.is_staff:
            raise Http404("Access denied")

        try:
            document = Document.objects.get(id=doc_id, case=case)
        except Document.DoesNotExist:
            raise Http404("Document not found")
        
        # Get the actual Cloudinary URL
        if document.file:
            file_url = document.file.url
            
            # Fetch file from Cloudinary
            response = requests.get(file_url, stream=True)
            
            if response.status_code == 200:
                # Create HTTP response with file content
                http_response = HttpResponse(
                    response.content,
                    content_type=document.file_type or 'application/octet-stream'
                )
                http_response['Content-Disposition'] = f'inline; filename="{document.file_name}"'
                http_response['Content-Length'] = document.file_size
                return http_response
        
        raise Http404("File not found")
    
    
    @action(detail=True, methods=['get'])
    def ombudsman_eligibility(self, request, pk=None):
        """
        Check ombudsman escalation eligibility for a case.
        
        Returns detailed eligibility status and days remaining.
        Endpoint: GET /api/cases/{id}/ombudsman_eligibility/
        """
        case = self.get_object()
        ombudsman_status = case.get_ombudsman_status()
        
        return Response({
            'case_number': case.case_number,
            'current_status': case.status,
            'is_already_escalated': case.is_escalated_to_ombudsman,
            **ombudsman_status,
        })
    
    @action(detail=True, methods=['post'])
    def escalate_to_ombudsman(self, request, pk=None):
        """
        Attempt to escalate case to ombudsman.
        
        Only succeeds if case meets eligibility criteria.
        Endpoint: POST /api/cases/{id}/escalate_to_ombudsman/
        """
        case = self.get_object()
        
        # Check eligibility
        is_eligible, reason = case.is_eligible_for_ombudsman_escalation()
        
        if not is_eligible:
            return Response({
                'success': False,
                'message': reason,
                'ombudsman_status': case.get_ombudsman_status(),
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Attempt escalation via service
        success, message = CaseService.check_and_escalate_to_ombudsman(case)
        
        case.refresh_from_db()
        
        if success:
            return Response({
                'success': True,
                'message': message,
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        """
        Manually update case status.
        
        Handles transitions like 'email sent', 'under review', etc.
        Endpoint: POST /api/cases/{id}/update_status/
        
        Request body:
        {
            "new_status": "under_review",
            "notes": "Email sent to insurance company"
        }
        """
        case = self.get_object()
        
        # Get new status from request
        new_status = request.data.get('new_status')
        notes = request.data.get('notes', '')
        
        if not new_status:
            return Response({
                'success': False,
                'message': 'new_status field is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Validate transition
        is_valid, reason = case.can_transition_to(new_status)
        if not is_valid:
            return Response({
                'success': False,
                'message': reason,
                'current_status': case.status,
                'valid_transitions': self._get_valid_transitions(case),
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update status via service
        success, message = CaseService.update_case_status(case, new_status, notes)
        
        case.refresh_from_db()
        
        if success:
            return Response({
                'success': True,
                'message': message,
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'], url_path='generate_draft_email')
    def generate_draft_email(self, request, pk=None):
        """
        Generate an AI-powered draft grievance email using case details and document summaries.

        Endpoint: POST /api/cases/{id}/generate_draft_email/
        Returns: { "success": true, "email_body": "..." }
        """
        case = self.get_object()

        # Collect AI summaries from all documents attached to this case
        document_summaries = list(
            case.documents.exclude(ai_summary='').values_list('ai_summary', flat=True)
        )

        try:
            from .ai_service import generate_draft_email as ai_generate_draft
            email_body = ai_generate_draft(case, document_summaries)

            # Strip accidental markdown code fences some models add around HTML
            import re as _re
            email_body = _re.sub(r'^```[a-z]*\s*', '', email_body.strip(), flags=_re.IGNORECASE)
            email_body = _re.sub(r'\s*```$', '', email_body.strip())

            return Response({
                'success': True,
                'email_body': email_body,
                'documents_used': len(document_summaries),
            })
        except ValueError as exc:
            # API key not configured
            return Response(
                {'success': False, 'message': str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Exception as exc:
            logger.error("generate_draft_email failed for case %s: %s", case.pk, exc)
            return Response(
                {'success': False, 'message': f'AI draft generation failed: {exc}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    @action(detail=True, methods=['post'])
    def send_email(self, request, pk=None):
        """
        Send grievance email via Gmail.

        Endpoint: POST /api/cases/{id}/send_email/
        
        Request body:
        {
            "email_body": "The grievance letter content",
            "cc_emails": ["optional@email.com"]  # Optional
        }
        
        Returns:
        {
            "success": true,
            "message": "Email sent successfully",
            "message_id": "gmail_message_id",
            "thread_id": "gmail_thread_id"
        }
        """
        case = self.get_object()
        user = request.user
        email_body = request.data.get('email_body')
        cc_emails = request.data.get('cc_emails', [])
        
        # Validate input
        if not email_body:
            return Response({
                'success': False,
                'message': 'email_body is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if user has Gmail connected
        if not user.gmail_connected or not user.gmail_refresh_token:
            return Response({
                'success': False,
                'message': 'Gmail account not connected. Please connect your Gmail first.',
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            # Decrypt refresh token
            refresh_token = GmailEncryption.decrypt(user.gmail_refresh_token)
            
            if not refresh_token:
                return Response({
                    'success': False,
                    'message': 'Failed to decrypt Gmail refresh token',
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Get fresh access token
            access_token = GmailSendService.refresh_access_token(refresh_token)
            
            if not access_token:
                return Response({
                    'success': False,
                    'message': 'Failed to refresh Gmail access token. Please reconnect your Gmail account.',
                }, status=status.HTTP_401_UNAUTHORIZED)
            
            # Get insurance company email
            insurance_company_email = case.insurance_company.grievance_email if case.insurance_company else None
            
            if not insurance_company_email:
                return Response({
                    'success': False,
                    'message': 'Insurance company grievance email not available',
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Send email via Gmail API
            result = GmailSendService.send_email(
                access_token=access_token,
                from_email=user.gmail_email,
                to_email=insurance_company_email,
                subject=f"Insurance Grievance - Policy {case.policy_number}",
                body=email_body,
                cc_emails=cc_emails
            )
            
            if not result['success']:
                return Response({
                    'success': False,
                    'message': result['error'],
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create EmailTracking record
            email_tracking = EmailTracking.objects.create(
                case=case,
                email_type='outbound',
                from_email=user.gmail_email,
                to_email=insurance_company_email,
                cc_emails=', '.join(cc_emails) if cc_emails else '',
                subject=f"Insurance Grievance - Policy {case.policy_number}",
                body=email_body,
                status='sent',
                sent_at=timezone.now(),
                gmail_message_id=result['message_id'],
                gmail_thread_id=result['thread_id'],
                is_automated=True,
                created_by=user
            )
            
            # Update case status and save Gmail thread ID for reply tracking
            case.status = 'submitted'
            case.gmail_thread_id = result['thread_id']
            case.gmail_message_id = result['message_id']
            case.save(update_fields=['status', 'gmail_thread_id', 'gmail_message_id', 'updated_at'])
            
            # Add timeline event
            CaseTimeline.objects.create(
                case=case,
                event_type='email_sent',
                description=f'Grievance email sent to {insurance_company_email}',
                created_by=user
            )
            
            logger.info(f"Grievance email sent for case {case.case_number} by user {user.email}")
            
            return Response({
                'success': True,
                'message': 'Email sent successfully',
                'message_id': result['message_id'],
                'thread_id': result['thread_id'],
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            logger.error(f"Error sending email for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': 'Failed to send email',
                'error': str(e),
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def submit_manual_reply(self, request, pk=None):
        """
        Submit manually entered email reply.
        
        Endpoint: POST /api/cases/{id}/submit_manual_reply/
        Body: {"reply_body": "email content"}
        
        Actions:
        - Find latest inbound EmailTracking for this case
        - Update reply_body, is_manual_entry=True, manual_entry_submitted_at=now()
        - Set case.gmail_tracking_stopped=True
        - Mark related email_reply notifications as read
        - Return success
        """
        from .models import Notification
        
        case = self.get_object()
        reply_body = request.data.get('reply_body', '').strip()
        
        if not reply_body:
            return Response({
                'success': False,
                'message': 'Reply body is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Find latest inbound EmailTracking for this case
            latest_inbound = case.emails.filter(
                email_type='inbound'
            ).order_by('-created_at').first()
            
            if not latest_inbound:
                return Response({
                    'success': False,
                    'message': 'No inbound email found for this case',
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Update the EmailTracking record with manual entry
            latest_inbound.reply_body = reply_body
            latest_inbound.is_manual_entry = True
            latest_inbound.manual_entry_submitted_at = timezone.now()
            latest_inbound.save(update_fields=[
                'reply_body',
                'is_manual_entry',
                'manual_entry_submitted_at',
                'updated_at'
            ])
            
            # Stop Gmail tracking for this case
            case.gmail_tracking_stopped = True
            case.save(update_fields=['gmail_tracking_stopped', 'updated_at'])
            
            # Mark related email_reply notifications as read
            notifications_updated = Notification.objects.filter(
                type='email_reply',
                case=case,
                is_read=False
            ).update(is_read=True)
            
            # Create timeline event
            CaseTimeline.objects.create(
                case=case,
                event_type='comment_added',
                description=f'Manual reply submitted by user. Gmail tracking stopped.',
                created_by=request.user
            )
            
            logger.info(
                f"Manual reply submitted for case {case.case_number}. "
                f"Notifications marked as read: {notifications_updated}"
            )
            
            return Response({
                'success': True,
                'message': 'Manual reply submitted successfully. Gmail tracking stopped for this case.',
                'data': {
                    'case_number': case.case_number,
                    'notifications_marked_read': notifications_updated,
                    'gmail_tracking_stopped': True,
                }
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error submitting manual reply for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': f'Failed to submit manual reply: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def report_false_notification(self, request, pk=None):
        """
        Report false email notification.
        
        Endpoint: POST /api/cases/{id}/report_false_notification/
        Body: {"notification_id": 123, "reason": "optional"}
        
        Actions:
        - Mark notification as read
        - Log the false positive
        - Don't stop tracking (keep monitoring)
        - Return success
        """
        from .models import Notification
        
        case = self.get_object()
        notification_id = request.data.get('notification_id')
        reason = request.data.get('reason', 'No reason provided')
        
        if not notification_id:
            return Response({
                'success': False,
                'message': 'notification_id is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Find and mark notification as read
            notification = Notification.objects.get(
                id=notification_id,
                case=case,
                user=request.user
            )
            
            notification.mark_as_read()
            
            # Log the false positive
            logger.warning(
                f"False notification reported for case {case.case_number}. "
                f"Notification ID: {notification_id}, Reason: {reason}"
            )
            
            # Create timeline event
            CaseTimeline.objects.create(
                case=case,
                event_type='comment_added',
                description=f'False notification reported (ID: {notification_id}). Reason: {reason}',
                created_by=request.user
            )
            
            return Response({
                'success': True,
                'message': 'False notification reported successfully. Tracking continues.',
                'data': {
                    'case_number': case.case_number,
                    'notification_id': notification_id,
                    'gmail_tracking_stopped': case.gmail_tracking_stopped,
                }
            }, status=status.HTTP_200_OK)
            
        except Notification.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Notification not found or does not belong to this case/user',
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error reporting false notification for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': f'Failed to report false notification: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['get'])
    def admin_decision_status(self, request, pk=None):
        """
        Get admin decision status for manual reply entries.
        
        Endpoint: GET /api/cases/{id}/admin_decision_status/
        
        Returns the latest manual entry with its admin decision details.
        Useful for showing decision status to users in frontend.
        """
        case = self.get_object()
        
        # Find latest manual entry for this case
        manual_entry = EmailTracking.objects.filter(
            case=case,
            is_manual_entry=True
        ).order_by('-manual_entry_submitted_at').first()
        
        if not manual_entry:
            return Response({
                'success': True,
                'has_manual_entry': False,
                'message': 'No manual reply entry found for this case',
            }, status=status.HTTP_200_OK)
        
        return Response({
            'success': True,
            'has_manual_entry': True,
            'data': {
                'admin_decision': manual_entry.admin_decision,
                'admin_decision_display': manual_entry.get_admin_decision_display(),
                'admin_decision_notes': manual_entry.admin_decision_notes,
                'admin_decision_at': manual_entry.admin_decision_at,
                'admin_decision_by': manual_entry.admin_decision_by.email if manual_entry.admin_decision_by else None,
                'manual_entry_submitted_at': manual_entry.manual_entry_submitted_at,
                'reply_body_preview': manual_entry.reply_body[:200] if manual_entry.reply_body else None,
            }
        }, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['get', 'post'])
    def ombudsman_guide_progress(self, request, pk=None):
        """
        Get or update ombudsman guide progress.
        
        GET /api/cases/{id}/ombudsman_guide_progress/
        - Returns current progress (or creates new if doesn't exist)
        
        POST /api/cases/{id}/ombudsman_guide_progress/
        - Updates current_step and/or completed_steps
        - Body: { "current_step": 5, "completed_steps": [1,2,3,4,5], "is_completed": false }
        """
        from .models import OmbudsmanGuideProgress
        
        case = self.get_object()
        
        # GET: Retrieve progress
        if request.method == 'GET':
            # Get or create progress record
            progress, created = OmbudsmanGuideProgress.objects.get_or_create(
                case=case,
                user=request.user,
                defaults={
                    'current_step': 1,
                    'completed_steps': [],
                    'is_completed': False,
                }
            )
            
            return Response({
                'success': True,
                'data': {
                    'current_step': progress.current_step,
                    'completed_steps': progress.completed_steps,
                    'is_completed': progress.is_completed,
                    'completed_at': progress.completed_at,
                    'total_steps': 15,
                }
            }, status=status.HTTP_200_OK)
        
        # POST: Update progress
        try:
            progress, created = OmbudsmanGuideProgress.objects.get_or_create(
                case=case,
                user=request.user,
                defaults={
                    'current_step': 1,
                    'completed_steps': [],
                    'is_completed': False,
                }
            )
            
            # Update current step if provided
            if 'current_step' in request.data:
                current_step = int(request.data['current_step'])
                if 1 <= current_step <= 15:
                    progress.current_step = current_step
                else:
                    return Response({
                        'success': False,
                        'message': 'current_step must be between 1 and 15',
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            # Update completed steps if provided
            if 'completed_steps' in request.data:
                completed_steps = request.data['completed_steps']
                if isinstance(completed_steps, list):
                    # Validate all steps are in range
                    if all(1 <= step <= 15 for step in completed_steps):
                        progress.completed_steps = completed_steps
                    else:
                        return Response({
                            'success': False,
                            'message': 'All completed_steps must be between 1 and 15',
                        }, status=status.HTTP_400_BAD_REQUEST)
            
            # Update completion status if provided
            if 'is_completed' in request.data:
                is_completed = request.data['is_completed']
                if is_completed and not progress.is_completed:
                    progress.mark_completed()
                elif not is_completed and progress.is_completed:
                    progress.is_completed = False
                    progress.completed_at = None
            
            progress.save()
            
            return Response({
                'success': True,
                'message': 'Progress updated successfully',
                'data': {
                    'current_step': progress.current_step,
                    'completed_steps': progress.completed_steps,
                    'is_completed': progress.is_completed,
                    'completed_at': progress.completed_at,
                    'total_steps': 15,
                }
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error updating ombudsman guide progress for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': f'Failed to update progress: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @staticmethod
    def _get_valid_transitions(case: Case) -> list:
        """Get list of valid next statuses for a case."""
        valid_transitions = {
            'draft': ['submitted'],
            'submitted': ['under_review', 'rejected'],
            'under_review': ['rejected', 'escalated_to_ombudsman', 'resolved'],
            'rejected': ['escalated_to_ombudsman'],
            'escalated_to_ombudsman': ['resolved', 'closed'],
            'resolved': ['closed'],
            'closed': [],
        }
        return valid_transitions.get(case.status, [])


class CaseTimelineViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for CaseTimeline model.
    Provides read-only access to case audit trail.
    """
    
    permission_classes = [IsAuthenticated]
    serializer_class = CaseTimelineSerializer
    
    def get_queryset(self):
        """Filter timeline events to show only for user's cases."""
        user = self.request.user
        
        # Optimize with select_related for case and user relationships
        queryset = CaseTimeline.objects.select_related(
            'case',
            'case__user',
            'case__insurance_company',
            'created_by'
        )
        
        if user.is_staff:
            return queryset.order_by('-created_at')
        return queryset.filter(case__user=user).order_by('-created_at')


class EmailTrackingViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for EmailTracking model.
    Provides read-only access to email metadata and tracking.
    """
    
    permission_classes = [IsAuthenticated]
    serializer_class = EmailTrackingSerializer
    
    def get_queryset(self):
        """Filter emails to show only for user's cases."""
        user = self.request.user
        
        # Optimize with select_related for case and user relationships
        queryset = EmailTracking.objects.select_related(
            'case',
            'case__user',
            'case__insurance_company',
            'created_by'
        )
        
        if user.is_staff:
            return queryset.order_by('-created_at')
        return queryset.filter(case__user=user).order_by('-created_at')


class CaseStatusView:
    """
    Helper view class for getting comprehensive case status information.
    Used by the case detail endpoint.
    """
    
    @staticmethod
    def get_case_status(case_id: int) -> dict:
        """
        Get comprehensive status information for a case.
        
        Returns dict with:
        - case details
        - ombudsman eligibility
        - timeline summary
        - email summary
        - document summary
        """
        case = get_object_or_404(Case, id=case_id)
        
        return {
            'case': CaseDetailSerializer(case).data,
            'ombudsman_status': case.get_ombudsman_status(),
            'email_summary': EmailTrackingService.get_email_summary(case),
            'timeline_count': case.timeline_events.count(),
            'document_count': case.documents.count(),
        }


@api_view(['GET'])
@permission_classes([AllowAny])
def get_insurance_types(request):
    """
    Get available insurance type choices.
    
    GET /api/insurance-types/
    
    Returns:
    {
        "insurance_types": [
            {"value": "motor", "label": "Motor Insurance"},
            ...
        ]
    }
    """
    insurance_types = [
        {"value": choice[0], "label": choice[1]}
        for choice in Case.INSURANCE_TYPE_CHOICES
    ]
    
    return Response({
        'insurance_types': insurance_types
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def document_proxy(request, document_id):
    """
    Proxy endpoint to serve document files.
    This allows secure access to Cloudinary private resources.

    GET /api/documents/<id>/file/
    """
    from django.http import HttpResponse, HttpResponseRedirect
    import requests

    user = request.user
    document = get_object_or_404(Document, id=document_id)
    
    # Check if user has permission to access this document
    has_access = False
    
    # Case owner
    if document.case.user == user:
        has_access = True
    
    # Admin/Staff
    if user.is_staff or user.is_superuser:
        has_access = True
    
    # Medical reviewer with assignment containing this document
    if hasattr(user, 'is_medical_reviewer') and user.is_medical_reviewer:
        from claimchase.apps.medical_review.models import AssignmentDocument
        has_access = AssignmentDocument.objects.filter(
            document=document,
            assignment__reviewer=user
        ).exists()
    
    if not has_access:
        return Response(
            {'error': 'You do not have permission to access this document'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Get the file URL
    if document.file:
        try:
            # For Cloudinary raw files, use the direct URL which includes extension
            # The file.url already has the correct format
            file_url = document.file.url
            
            # Log for debugging
            logger.info(f"Document URL: {file_url}")
            
            # Redirect to the direct Cloudinary URL
            return HttpResponseRedirect(file_url)
        except Exception as e:
            logger.error(f"Error getting document URL: {e}")
            return Response(
                {'error': f'Failed to get document URL: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    return Response(
        {'error': 'Document file not found'},
        status=status.HTTP_404_NOT_FOUND
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_notifications(request):
    """
    Get all notifications for the authenticated user.
    Query params:
    - unread_only: true/false (default: false)
    - limit: number of notifications to return (default: 20)
    """
    from .models import Notification
    from django.core.paginator import Paginator
    
    unread_only = request.query_params.get('unread_only', 'false').lower() == 'true'
    limit = int(request.query_params.get('limit', 20))
    
    # Optimize with select_related for case and user relationships
    notifications = Notification.objects.filter(
        user=request.user
    ).select_related('case', 'case__insurance_company')
    
    if unread_only:
        notifications = notifications.filter(is_read=False)
    
    # Paginate
    paginator = Paginator(notifications, limit)
    page_number = request.query_params.get('page', 1)
    page_obj = paginator.get_page(page_number)
    
    data = [{
        'id': n.id,
        'type': n.type,
        'title': n.title,
        'message': n.message,
        'is_read': n.is_read,
        'action_url': n.action_url,
        'created_at': n.created_at.isoformat(),
        'case_id': n.case_id if n.case else None,
    } for n in page_obj]
    
    return Response({
        'notifications': data,
        'unread_count': Notification.objects.filter(user=request.user, is_read=False).count(),
        'total_count': paginator.count,
        'has_next': page_obj.has_next(),
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notification_id):
    """Mark a specific notification as read."""
    from .models import Notification
    
    notification = get_object_or_404(Notification, id=notification_id, user=request.user)
    notification.mark_as_read()
    
    return Response({'success': True, 'message': 'Notification marked as read'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    """Mark all notifications as read for the authenticated user."""
    from .models import Notification
    
    updated = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    
    return Response({
        'success': True,
        'message': f'{updated} notifications marked as read',
        'updated_count': updated
    })

"""
DRF Views for grievance_core app.
Handles API endpoints for case management and status tracking.
"""

from rest_framework import viewsets, status, filters
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.http import HttpResponse, Http404
from django.utils import timezone
import logging
import requests

from .models import InsuranceCompany, Case, CaseTimeline, EmailTracking, Document
from .serializers import (
    InsuranceCompanySerializer,
    CaseDetailSerializer,
    CaseListSerializer,
    CaseCreateSerializer,
    CaseTimelineSerializer,
    EmailTrackingSerializer,
    DocumentBriefSerializer,
    CaseStatusResponseSerializer,
)
from .services import CaseService, EmailTrackingService, DocumentService
from .gmail_service import GmailSendService, GmailEncryption

logger = logging.getLogger(__name__)


class InsuranceCompanyViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for Insurance Company model.
    Provides list and retrieve endpoints for insurance companies.
    """
    queryset = InsuranceCompany.objects.filter(is_active=True)
    serializer_class = InsuranceCompanySerializer
    permission_classes = [AllowAny]  # Public access for company list
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'category']
    ordering_fields = ['name', 'category', 'created_at']
    ordering = ['name']
    
    def get_queryset(self):
        """Filter by category if provided."""
        queryset = super().get_queryset()
        category = self.request.query_params.get('category', None)
        if category:
            queryset = queryset.filter(category=category)
        return queryset


class CaseViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Case model.
    Provides full CRUD operations and custom actions for case management.
    """
    
    permission_classes = [IsAuthenticated]
    queryset = Case.objects.all()
    
    def get_queryset(self):
        """Filter cases to show only user's cases (unless admin)."""
        user = self.request.user
        
        # Base queryset with optimized queries
        queryset = Case.objects.select_related(
            'user',
            'insurance_company'
        ).prefetch_related(
            'timeline_events',
            'timeline_events__created_by',
            'emails',
            'emails__created_by',
            'documents',
            'documents__uploaded_by'
        )
        
        if user.is_staff:
            return queryset
        return queryset.filter(user=user)
    
    def get_serializer_class(self):
        """Use different serializers for list, detail, and create views."""
        if self.action == 'retrieve':
            return CaseDetailSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return CaseCreateSerializer
        return CaseListSerializer
    
    def perform_create(self, serializer):
        """Automatically set the user when creating a case."""
        serializer.save(user=self.request.user)
    
    @action(detail=True, methods=['get'])
    def status(self, request, pk=None):
        """
        Get detailed status information for a case.
        
        Returns case status, ombudsman eligibility, and timeline summary.
        Endpoint: GET /api/cases/{id}/status/
        """
        case = self.get_object()
        
        response_data = {
            'case': CaseDetailSerializer(case).data,
            'status_summary': {
                'case_number': case.case_number,
                'current_status': case.status,
                'status_display': case.get_status_display(),
                'priority': case.priority,
                'is_escalated': case.is_escalated_to_ombudsman,
                'ombudsman_eligibility': case.get_ombudsman_status(),
                'days_since_submission': case.get_days_since_submission(),
                'timeline_count': case.timeline_events.count(),
                'document_count': case.documents.count(),
                'email_count': case.emails.count(),
                'last_update': case.updated_at.isoformat(),
            }
        }
        
        serializer = CaseStatusResponseSerializer(response_data)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def check_for_replies(self, request, pk=None):
        """
        Check for email replies related to this case.
        
        Simulates checking an email provider and updates case status if reply found.
        Endpoint: POST /api/cases/{id}/check_for_replies/
        """
        case = self.get_object()
        
        success, message = EmailTrackingService.check_for_replies(case.id)
        
        if success:
            case.refresh_from_db()
            return Response({
                'success': True,
                'message': message,
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def mark_as_sent(self, request, pk=None):
        """
        Mark a case as having email sent (status: 'sent').
        
        Convenience action for transitioning draft cases to 'sent' status.
        Endpoint: POST /api/cases/{id}/mark_as_sent/
        
        Request body (optional):
        {
            "notes": "Email sent to insurance company"
        }
        """
        case = self.get_object()
        notes = request.data.get('notes', 'Email sent')
        
        # Validate current status - only draft can be marked as sent
        if case.status != 'draft':
            return Response({
                'success': False,
                'message': f'Cannot mark as sent - current status is {case.status}. Only draft cases can be marked as sent.',
                'current_status': case.status,
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update status to submitted (which represents "sent")
        success, message = CaseService.update_case_status(case, 'submitted', notes)
        
        case.refresh_from_db()
        
        if success:
            return Response({
                'success': True,
                'message': 'Case marked as sent successfully',
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def timeline(self, request, pk=None):
        """
        Get timeline events for a case.
        
        Returns all status changes and events in chronological order.
        Endpoint: GET /api/cases/{id}/timeline/
        """
        case = self.get_object()
        timeline_events = case.timeline_events.all().order_by('-created_at')
        
        serializer = CaseTimelineSerializer(timeline_events, many=True)
        return Response({
            'case_number': case.case_number,
            'event_count': timeline_events.count(),
            'events': serializer.data,
        })
    
    @action(detail=True, methods=['get'])
    def emails(self, request, pk=None):
        """
        Get email tracking for a case.
        
        Returns all inbound and outbound emails related to the case.
        Endpoint: GET /api/cases/{id}/emails/
        """
        case = self.get_object()
        emails = case.emails.all().order_by('-created_at')
        
        serializer = EmailTrackingSerializer(emails, many=True)
        return Response({
            'case_number': case.case_number,
            'email_count': emails.count(),
            'emails': serializer.data,
        })
    
    @action(detail=True, methods=['get', 'post'], url_path='documents')
    def documents(self, request, pk=None):
        """
        Get or upload documents for a case.
        
        GET /api/cases/{id}/documents/ - List all documents
        POST /api/cases/{id}/documents/ - Upload a new document
        
        POST body (multipart/form-data):
        {
            "file": <file>,
            "document_type": "policy_document",
            "description": "Optional description"
        }
        """
        case = self.get_object()
        
        if request.method == 'POST':
            # Handle file upload
            file = request.FILES.get('file')
            document_type = request.data.get('document_type', 'other')
            description = request.data.get('description', '')
            
            if not file:
                return Response({
                    'success': False,
                    'message': 'No file provided',
                }, status=status.HTTP_400_BAD_REQUEST)
            
            try:
                # Create document record
                document = Document.objects.create(
                    case=case,
                    uploaded_by=request.user,
                    document_type=document_type,
                    file=file,
                    file_name=file.name,
                    file_size=file.size,
                    file_type=file.content_type,
                    description=description,
                )
                
                # Add timeline event
                CaseTimeline.objects.create(
                    case=case,
                    event_type='document_uploaded',
                    description=f'Document uploaded: {file.name}',
                    created_by=request.user
                )
                
                return Response({
                    'success': True,
                    'message': 'Document uploaded successfully',
                    'document': DocumentBriefSerializer(document).data,
                }, status=status.HTTP_201_CREATED)
                
            except Exception as e:
                logger.error(f"Error uploading document: {e}")
                return Response({
                    'success': False,
                    'message': f'Failed to upload document: {str(e)}',
                }, status=status.HTTP_400_BAD_REQUEST)
        
        # GET request - list documents
        documents = case.documents.all().order_by('-created_at')
        
        serializer = DocumentBriefSerializer(documents, many=True, context={'request': request})
        return Response({
            'case_number': case.case_number,
            'document_count': documents.count(),
            'verified_count': documents.filter(is_verified=True).count(),
            'documents': serializer.data,
        })
    
    @action(detail=True, methods=['get'], url_path='document-download', permission_classes=[IsAuthenticated])
    def download_document(self, request, pk=None):
        """
        Proxy endpoint - ONLY accessible from frontend proxy server.
        Validates origin to prevent direct access.
        """
        from django.conf import settings
        
        # SECURITY: Only allow requests from frontend proxy
        origin = request.META.get('HTTP_ORIGIN', '')
        referer = request.META.get('HTTP_REFERER', '')
        allowed = getattr(settings, 'ALLOWED_DOCUMENT_ORIGINS', [])
        
        if not any(origin.startswith(o) or referer.startswith(o) for o in allowed):
            raise Http404("Direct access not allowed")
        
        from claimchase.apps.consumer_disputes.document_access import DocumentAccessToken
        
        # Get temporary access token from query parameter
        temp_token = request.GET.get('access')
        
        if not temp_token:
            raise Http404("Access token required")
        
        # Validate temporary token
        token_data = DocumentAccessToken.validate(temp_token)
        
        if not token_data:
            raise Http404("Invalid or expired access token")
        
        doc_id = token_data['document_id']

        # Verify token is for this document type
        if token_data['document_type'] != 'case':
            raise Http404("Token mismatch")

        try:
            case = Case.objects.get(id=pk)
        except Case.DoesNotExist:
            raise Http404("Case not found")

        # Verify user from token has access
        from claimchase.apps.users.models import CustomUser
        try:
            user = CustomUser.objects.get(id=token_data['user_id'])
        except CustomUser.DoesNotExist:
            raise Http404("User not found")

        if case.user != user and not user.is_staff:
            raise Http404("Access denied")

        try:
            document = Document.objects.get(id=doc_id, case=case)
        except Document.DoesNotExist:
            raise Http404("Document not found")
        
        # Get the actual Cloudinary URL
        if document.file:
            file_url = document.file.url
            
            # Fetch file from Cloudinary
            response = requests.get(file_url, stream=True)
            
            if response.status_code == 200:
                # Create HTTP response with file content
                http_response = HttpResponse(
                    response.content,
                    content_type=document.file_type or 'application/octet-stream'
                )
                http_response['Content-Disposition'] = f'inline; filename="{document.file_name}"'
                http_response['Content-Length'] = document.file_size
                return http_response
        
        raise Http404("File not found")
    
    
    @action(detail=True, methods=['get'])
    def ombudsman_eligibility(self, request, pk=None):
        """
        Check ombudsman escalation eligibility for a case.
        
        Returns detailed eligibility status and days remaining.
        Endpoint: GET /api/cases/{id}/ombudsman_eligibility/
        """
        case = self.get_object()
        ombudsman_status = case.get_ombudsman_status()
        
        return Response({
            'case_number': case.case_number,
            'current_status': case.status,
            'is_already_escalated': case.is_escalated_to_ombudsman,
            **ombudsman_status,
        })
    
    @action(detail=True, methods=['post'])
    def escalate_to_ombudsman(self, request, pk=None):
        """
        Attempt to escalate case to ombudsman.
        
        Only succeeds if case meets eligibility criteria.
        Endpoint: POST /api/cases/{id}/escalate_to_ombudsman/
        """
        case = self.get_object()
        
        # Check eligibility
        is_eligible, reason = case.is_eligible_for_ombudsman_escalation()
        
        if not is_eligible:
            return Response({
                'success': False,
                'message': reason,
                'ombudsman_status': case.get_ombudsman_status(),
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Attempt escalation via service
        success, message = CaseService.check_and_escalate_to_ombudsman(case)
        
        case.refresh_from_db()
        
        if success:
            return Response({
                'success': True,
                'message': message,
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        """
        Manually update case status.
        
        Handles transitions like 'email sent', 'under review', etc.
        Endpoint: POST /api/cases/{id}/update_status/
        
        Request body:
        {
            "new_status": "under_review",
            "notes": "Email sent to insurance company"
        }
        """
        case = self.get_object()
        
        # Get new status from request
        new_status = request.data.get('new_status')
        notes = request.data.get('notes', '')
        
        if not new_status:
            return Response({
                'success': False,
                'message': 'new_status field is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Validate transition
        is_valid, reason = case.can_transition_to(new_status)
        if not is_valid:
            return Response({
                'success': False,
                'message': reason,
                'current_status': case.status,
                'valid_transitions': self._get_valid_transitions(case),
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update status via service
        success, message = CaseService.update_case_status(case, new_status, notes)
        
        case.refresh_from_db()
        
        if success:
            return Response({
                'success': True,
                'message': message,
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        else:
            return Response({
                'success': False,
                'message': message,
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def send_email(self, request, pk=None):
        """
        Send grievance email via Gmail.
        
        Endpoint: POST /api/cases/{id}/send_email/
        
        Request body:
        {
            "email_body": "The grievance letter content",
            "cc_emails": ["optional@email.com"]  # Optional
        }
        
        Returns:
        {
            "success": true,
            "message": "Email sent successfully",
            "message_id": "gmail_message_id",
            "thread_id": "gmail_thread_id"
        }
        """
        case = self.get_object()
        user = request.user
        email_body = request.data.get('email_body')
        cc_emails = request.data.get('cc_emails', [])
        
        # Validate input
        if not email_body:
            return Response({
                'success': False,
                'message': 'email_body is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if user has Gmail connected
        if not user.gmail_connected or not user.gmail_refresh_token:
            return Response({
                'success': False,
                'message': 'Gmail account not connected. Please connect your Gmail first.',
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            # Decrypt refresh token
            refresh_token = GmailEncryption.decrypt(user.gmail_refresh_token)
            
            if not refresh_token:
                return Response({
                    'success': False,
                    'message': 'Failed to decrypt Gmail refresh token',
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Get fresh access token
            access_token = GmailSendService.refresh_access_token(refresh_token)
            
            if not access_token:
                return Response({
                    'success': False,
                    'message': 'Failed to refresh Gmail access token. Please reconnect your Gmail account.',
                }, status=status.HTTP_401_UNAUTHORIZED)
            
            # Get insurance company email
            insurance_company_email = case.insurance_company.grievance_email if case.insurance_company else None
            
            if not insurance_company_email:
                return Response({
                    'success': False,
                    'message': 'Insurance company grievance email not available',
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Send email via Gmail API
            result = GmailSendService.send_email(
                access_token=access_token,
                from_email=user.gmail_email,
                to_email=insurance_company_email,
                subject=f"Insurance Grievance - Policy {case.policy_number}",
                body=email_body,
                cc_emails=cc_emails
            )
            
            if not result['success']:
                return Response({
                    'success': False,
                    'message': result['error'],
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create EmailTracking record
            email_tracking = EmailTracking.objects.create(
                case=case,
                email_type='outbound',
                from_email=user.gmail_email,
                to_email=insurance_company_email,
                cc_emails=', '.join(cc_emails) if cc_emails else '',
                subject=f"Insurance Grievance - Policy {case.policy_number}",
                body=email_body,
                status='sent',
                sent_at=timezone.now(),
                gmail_message_id=result['message_id'],
                gmail_thread_id=result['thread_id'],
                is_automated=True,
                created_by=user
            )
            
            # Update case status and save Gmail thread ID for reply tracking
            case.status = 'submitted'
            case.gmail_thread_id = result['thread_id']
            case.gmail_message_id = result['message_id']
            case.save(update_fields=['status', 'gmail_thread_id', 'gmail_message_id', 'updated_at'])
            
            # Add timeline event
            CaseTimeline.objects.create(
                case=case,
                event_type='email_sent',
                description=f'Grievance email sent to {insurance_company_email}',
                created_by=user
            )
            
            logger.info(f"Grievance email sent for case {case.case_number} by user {user.email}")
            
            return Response({
                'success': True,
                'message': 'Email sent successfully',
                'message_id': result['message_id'],
                'thread_id': result['thread_id'],
                'case': CaseDetailSerializer(case).data,
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            logger.error(f"Error sending email for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': 'Failed to send email',
                'error': str(e),
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def submit_manual_reply(self, request, pk=None):
        """
        Submit manually entered email reply.
        
        Endpoint: POST /api/cases/{id}/submit_manual_reply/
        Body: {"reply_body": "email content"}
        
        Actions:
        - Find latest inbound EmailTracking for this case
        - Update reply_body, is_manual_entry=True, manual_entry_submitted_at=now()
        - Set case.gmail_tracking_stopped=True
        - Mark related email_reply notifications as read
        - Return success
        """
        from .models import Notification
        
        case = self.get_object()
        reply_body = request.data.get('reply_body', '').strip()
        
        if not reply_body:
            return Response({
                'success': False,
                'message': 'Reply body is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Find latest inbound EmailTracking for this case
            latest_inbound = case.emails.filter(
                email_type='inbound'
            ).order_by('-created_at').first()
            
            if not latest_inbound:
                return Response({
                    'success': False,
                    'message': 'No inbound email found for this case',
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Update the EmailTracking record with manual entry
            latest_inbound.reply_body = reply_body
            latest_inbound.is_manual_entry = True
            latest_inbound.manual_entry_submitted_at = timezone.now()
            latest_inbound.save(update_fields=[
                'reply_body',
                'is_manual_entry',
                'manual_entry_submitted_at',
                'updated_at'
            ])
            
            # Stop Gmail tracking for this case
            case.gmail_tracking_stopped = True
            case.save(update_fields=['gmail_tracking_stopped', 'updated_at'])
            
            # Mark related email_reply notifications as read
            notifications_updated = Notification.objects.filter(
                type='email_reply',
                case=case,
                is_read=False
            ).update(is_read=True)
            
            # Create timeline event
            CaseTimeline.objects.create(
                case=case,
                event_type='comment_added',
                description=f'Manual reply submitted by user. Gmail tracking stopped.',
                created_by=request.user
            )
            
            logger.info(
                f"Manual reply submitted for case {case.case_number}. "
                f"Notifications marked as read: {notifications_updated}"
            )
            
            return Response({
                'success': True,
                'message': 'Manual reply submitted successfully. Gmail tracking stopped for this case.',
                'data': {
                    'case_number': case.case_number,
                    'notifications_marked_read': notifications_updated,
                    'gmail_tracking_stopped': True,
                }
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error submitting manual reply for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': f'Failed to submit manual reply: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def report_false_notification(self, request, pk=None):
        """
        Report false email notification.
        
        Endpoint: POST /api/cases/{id}/report_false_notification/
        Body: {"notification_id": 123, "reason": "optional"}
        
        Actions:
        - Mark notification as read
        - Log the false positive
        - Don't stop tracking (keep monitoring)
        - Return success
        """
        from .models import Notification
        
        case = self.get_object()
        notification_id = request.data.get('notification_id')
        reason = request.data.get('reason', 'No reason provided')
        
        if not notification_id:
            return Response({
                'success': False,
                'message': 'notification_id is required',
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Find and mark notification as read
            notification = Notification.objects.get(
                id=notification_id,
                case=case,
                user=request.user
            )
            
            notification.mark_as_read()
            
            # Log the false positive
            logger.warning(
                f"False notification reported for case {case.case_number}. "
                f"Notification ID: {notification_id}, Reason: {reason}"
            )
            
            # Create timeline event
            CaseTimeline.objects.create(
                case=case,
                event_type='comment_added',
                description=f'False notification reported (ID: {notification_id}). Reason: {reason}',
                created_by=request.user
            )
            
            return Response({
                'success': True,
                'message': 'False notification reported successfully. Tracking continues.',
                'data': {
                    'case_number': case.case_number,
                    'notification_id': notification_id,
                    'gmail_tracking_stopped': case.gmail_tracking_stopped,
                }
            }, status=status.HTTP_200_OK)
            
        except Notification.DoesNotExist:
            return Response({
                'success': False,
                'message': 'Notification not found or does not belong to this case/user',
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error reporting false notification for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': f'Failed to report false notification: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['get'])
    def admin_decision_status(self, request, pk=None):
        """
        Get admin decision status for manual reply entries.
        
        Endpoint: GET /api/cases/{id}/admin_decision_status/
        
        Returns the latest manual entry with its admin decision details.
        Useful for showing decision status to users in frontend.
        """
        case = self.get_object()
        
        # Find latest manual entry for this case
        manual_entry = EmailTracking.objects.filter(
            case=case,
            is_manual_entry=True
        ).order_by('-manual_entry_submitted_at').first()
        
        if not manual_entry:
            return Response({
                'success': True,
                'has_manual_entry': False,
                'message': 'No manual reply entry found for this case',
            }, status=status.HTTP_200_OK)
        
        return Response({
            'success': True,
            'has_manual_entry': True,
            'data': {
                'admin_decision': manual_entry.admin_decision,
                'admin_decision_display': manual_entry.get_admin_decision_display(),
                'admin_decision_notes': manual_entry.admin_decision_notes,
                'admin_decision_at': manual_entry.admin_decision_at,
                'admin_decision_by': manual_entry.admin_decision_by.email if manual_entry.admin_decision_by else None,
                'manual_entry_submitted_at': manual_entry.manual_entry_submitted_at,
                'reply_body_preview': manual_entry.reply_body[:200] if manual_entry.reply_body else None,
            }
        }, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['get', 'post'])
    def ombudsman_guide_progress(self, request, pk=None):
        """
        Get or update ombudsman guide progress.
        
        GET /api/cases/{id}/ombudsman_guide_progress/
        - Returns current progress (or creates new if doesn't exist)
        
        POST /api/cases/{id}/ombudsman_guide_progress/
        - Updates current_step and/or completed_steps
        - Body: { "current_step": 5, "completed_steps": [1,2,3,4,5], "is_completed": false }
        """
        from .models import OmbudsmanGuideProgress
        
        case = self.get_object()
        
        # GET: Retrieve progress
        if request.method == 'GET':
            # Get or create progress record
            progress, created = OmbudsmanGuideProgress.objects.get_or_create(
                case=case,
                user=request.user,
                defaults={
                    'current_step': 1,
                    'completed_steps': [],
                    'is_completed': False,
                }
            )
            
            return Response({
                'success': True,
                'data': {
                    'current_step': progress.current_step,
                    'completed_steps': progress.completed_steps,
                    'is_completed': progress.is_completed,
                    'completed_at': progress.completed_at,
                    'total_steps': 15,
                }
            }, status=status.HTTP_200_OK)
        
        # POST: Update progress
        try:
            progress, created = OmbudsmanGuideProgress.objects.get_or_create(
                case=case,
                user=request.user,
                defaults={
                    'current_step': 1,
                    'completed_steps': [],
                    'is_completed': False,
                }
            )
            
            # Update current step if provided
            if 'current_step' in request.data:
                current_step = int(request.data['current_step'])
                if 1 <= current_step <= 15:
                    progress.current_step = current_step
                else:
                    return Response({
                        'success': False,
                        'message': 'current_step must be between 1 and 15',
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            # Update completed steps if provided
            if 'completed_steps' in request.data:
                completed_steps = request.data['completed_steps']
                if isinstance(completed_steps, list):
                    # Validate all steps are in range
                    if all(1 <= step <= 15 for step in completed_steps):
                        progress.completed_steps = completed_steps
                    else:
                        return Response({
                            'success': False,
                            'message': 'All completed_steps must be between 1 and 15',
                        }, status=status.HTTP_400_BAD_REQUEST)
            
            # Update completion status if provided
            if 'is_completed' in request.data:
                is_completed = request.data['is_completed']
                if is_completed and not progress.is_completed:
                    progress.mark_completed()
                elif not is_completed and progress.is_completed:
                    progress.is_completed = False
                    progress.completed_at = None
            
            progress.save()
            
            return Response({
                'success': True,
                'message': 'Progress updated successfully',
                'data': {
                    'current_step': progress.current_step,
                    'completed_steps': progress.completed_steps,
                    'is_completed': progress.is_completed,
                    'completed_at': progress.completed_at,
                    'total_steps': 15,
                }
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Error updating ombudsman guide progress for case {case.case_number}: {e}")
            return Response({
                'success': False,
                'message': f'Failed to update progress: {str(e)}',
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @staticmethod
    def _get_valid_transitions(case: Case) -> list:
        """Get list of valid next statuses for a case."""
        valid_transitions = {
            'draft': ['submitted'],
            'submitted': ['under_review', 'rejected'],
            'under_review': ['rejected', 'escalated_to_ombudsman', 'resolved'],
            'rejected': ['escalated_to_ombudsman'],
            'escalated_to_ombudsman': ['resolved', 'closed'],
            'resolved': ['closed'],
            'closed': [],
        }
        return valid_transitions.get(case.status, [])


class CaseTimelineViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for CaseTimeline model.
    Provides read-only access to case audit trail.
    """
    
    permission_classes = [IsAuthenticated]
    serializer_class = CaseTimelineSerializer
    
    def get_queryset(self):
        """Filter timeline events to show only for user's cases."""
        user = self.request.user
        
        # Optimize with select_related for case and user relationships
        queryset = CaseTimeline.objects.select_related(
            'case',
            'case__user',
            'case__insurance_company',
            'created_by'
        )
        
        if user.is_staff:
            return queryset.order_by('-created_at')
        return queryset.filter(case__user=user).order_by('-created_at')


class EmailTrackingViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for EmailTracking model.
    Provides read-only access to email metadata and tracking.
    """
    
    permission_classes = [IsAuthenticated]
    serializer_class = EmailTrackingSerializer
    
    def get_queryset(self):
        """Filter emails to show only for user's cases."""
        user = self.request.user
        
        # Optimize with select_related for case and user relationships
        queryset = EmailTracking.objects.select_related(
            'case',
            'case__user',
            'case__insurance_company',
            'created_by'
        )
        
        if user.is_staff:
            return queryset.order_by('-created_at')
        return queryset.filter(case__user=user).order_by('-created_at')


class CaseStatusView:
    """
    Helper view class for getting comprehensive case status information.
    Used by the case detail endpoint.
    """
    
    @staticmethod
    def get_case_status(case_id: int) -> dict:
        """
        Get comprehensive status information for a case.
        
        Returns dict with:
        - case details
        - ombudsman eligibility
        - timeline summary
        - email summary
        - document summary
        """
        case = get_object_or_404(Case, id=case_id)
        
        return {
            'case': CaseDetailSerializer(case).data,
            'ombudsman_status': case.get_ombudsman_status(),
            'email_summary': EmailTrackingService.get_email_summary(case),
            'timeline_count': case.timeline_events.count(),
            'document_count': case.documents.count(),
        }


@api_view(['GET'])
@permission_classes([AllowAny])
def get_insurance_types(request):
    """
    Get available insurance type choices.
    
    GET /api/insurance-types/
    
    Returns:
    {
        "insurance_types": [
            {"value": "motor", "label": "Motor Insurance"},
            ...
        ]
    }
    """
    insurance_types = [
        {"value": choice[0], "label": choice[1]}
        for choice in Case.INSURANCE_TYPE_CHOICES
    ]
    
    return Response({
        'insurance_types': insurance_types
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def document_proxy(request, document_id):
    """
    Proxy endpoint to serve document files.
    This allows secure access to Cloudinary private resources.

    GET /api/documents/<id>/file/
    """
    from django.http import HttpResponse, HttpResponseRedirect
    import requests

    user = request.user
    document = get_object_or_404(Document, id=document_id)
    
    # Check if user has permission to access this document
    has_access = False
    
    # Case owner
    if document.case.user == user:
        has_access = True
    
    # Admin/Staff
    if user.is_staff or user.is_superuser:
        has_access = True
    
    # Medical reviewer with assignment containing this document
    if hasattr(user, 'is_medical_reviewer') and user.is_medical_reviewer:
        from claimchase.apps.medical_review.models import AssignmentDocument
        has_access = AssignmentDocument.objects.filter(
            document=document,
            assignment__reviewer=user
        ).exists()
    
    if not has_access:
        return Response(
            {'error': 'You do not have permission to access this document'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Get the file URL
    if document.file:
        try:
            # For Cloudinary raw files, use the direct URL which includes extension
            # The file.url already has the correct format
            file_url = document.file.url
            
            # Log for debugging
            logger.info(f"Document URL: {file_url}")
            
            # Redirect to the direct Cloudinary URL
            return HttpResponseRedirect(file_url)
        except Exception as e:
            logger.error(f"Error getting document URL: {e}")
            return Response(
                {'error': f'Failed to get document URL: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    return Response(
        {'error': 'Document file not found'},
        status=status.HTTP_404_NOT_FOUND
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_notifications(request):
    """
    Get all notifications for the authenticated user.
    Query params:
    - unread_only: true/false (default: false)
    - limit: number of notifications to return (default: 20)
    """
    from .models import Notification
    from django.core.paginator import Paginator
    
    unread_only = request.query_params.get('unread_only', 'false').lower() == 'true'
    limit = int(request.query_params.get('limit', 20))
    
    # Optimize with select_related for case and user relationships
    notifications = Notification.objects.filter(
        user=request.user
    ).select_related('case', 'case__insurance_company')
    
    if unread_only:
        notifications = notifications.filter(is_read=False)
    
    # Paginate
    paginator = Paginator(notifications, limit)
    page_number = request.query_params.get('page', 1)
    page_obj = paginator.get_page(page_number)
    
    data = [{
        'id': n.id,
        'type': n.type,
        'title': n.title,
        'message': n.message,
        'is_read': n.is_read,
        'action_url': n.action_url,
        'created_at': n.created_at.isoformat(),
        'case_id': n.case_id if n.case else None,
    } for n in page_obj]
    
    return Response({
        'notifications': data,
        'unread_count': Notification.objects.filter(user=request.user, is_read=False).count(),
        'total_count': paginator.count,
        'has_next': page_obj.has_next(),
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notification_id):
    """Mark a specific notification as read."""
    from .models import Notification
    
    notification = get_object_or_404(Notification, id=notification_id, user=request.user)
    notification.mark_as_read()
    
    return Response({'success': True, 'message': 'Notification marked as read'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    """Mark all notifications as read for the authenticated user."""
    from .models import Notification
    
    updated = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    
    return Response({
        'success': True,
        'message': f'{updated} notifications marked as read',
        'updated_count': updated
    })

