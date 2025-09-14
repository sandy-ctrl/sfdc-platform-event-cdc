import { LightningElement, wire, track } from 'lwc';
import getAccountsDatatableRecords from '@salesforce/apex/AccountEventPublisher.getAccountsRecords';
import getTotalAccounts from '@salesforce/apex/AccountEventPublisher.getTotalAccounts';
import deleteAccounts from '@salesforce/apex/AccountEventPublisher.deleteAccounts';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import { subscribe, unsubscribe, onError } from 'lightning/empApi';

const action = [
    { label: 'View', name: 'view' },
    { label: 'Edit', name: 'edit' },
    { label: 'Delete', name: 'delete' }
];

const column = [
    { label: 'Sr. No', fieldName: 'SrNo'},
    { label: 'Name', fieldName: 'Name' },
    { label: 'Phone', fieldName: 'Phone' },
    { label: 'Billing City', fieldName: 'BillingCity' },
    { label: 'Type', fieldName: 'Type' },
    { type: 'action', typeAttributes: { rowActions: action } }
];

export default class PlatformEventComponents extends NavigationMixin(LightningElement) {
    columns = column;
    @track accountData = [];
    @track wiredAccountsResult;
    @track selectedRowsIds = [];
    @track isLoading = false;
    //CDC Event
    channelName = '/data/AccountChangeEvent';
    //platform event
    // channelName = '/event/Account_Refresh__e';
    subscription = {};
    
    pageSize = 10;
    @track pageNumber = 1;
    totalRecords = 0;
    totalPages = 0;
    
    
    connectedCallback() {
        this.loadTotalRecords();
        this.handleSubscribe();
        this.registerErrorListener();
        // this.showToast('Toast Test', 'This is a test toast.', 'info');
    }

    disconnectedCallback() {
        this.handleUnsubscribe();
    }

    @wire(getAccountsDatatableRecords, { pageSize: '$pageSize', pageNumber: '$pageNumber'})
    getAllAccounts(result) {
        // console.log(result.data);
        this.wiredAccountsResult = result;
        this.isLoading = true;
        if (result.data) {
            this.accountData = result.data.map(( row, index ) => ({
                ...row,
                SrNo: String((this.pageNumber - 1) * this.pageSize + index + 1),
            }));
            // console.log(this.accountData);
        } else if (result.error) {
            console.error(result.error);
            this.showToast('Error', 'Failed to load account records', 'error');
            this.accountData = [];
        }

        this.isLoading = false;
    }

    loadTotalRecords() {
        this.isLoading = true;
        getTotalAccounts()
            .then(result => {
                this.totalRecords = result;
                this.totalPages = Math.ceil(this.totalRecords / this.pageSize);
            })
            .catch(error => {
                console.error(error);
                this.showToast('Error', 'Failed to load total records', 'error');
            })
            .finally(() => {
                this.isLoading = false;
            });
    }

    get isFirstPage() {
        return this.pageNumber == 1;
    }

    get isLastPage() {
        return this.pageNumber == this.totalPages;
    }

    handleNext() {
        if (this.pageNumber < this.totalPages) {
            this.pageNumber++
        }
    }

    handlePrevious() {
        if (this.pageNumber > 1) {
            this.pageNumber--;
        }
    }

    handleSubscribe() {
        const messageCallback = (response) => {
            console.log('CDC Event Received', JSON.stringify(response));            
            // console.log('Platform Event Received: ', JSON.stringify(response));
            
            const payload = response.data.payload;

            // Common CDC fields
            console.log('Event Type: ', payload.ChangeEventHeader.changeType); 
            console.log('Changed Fields: ', payload.ChangeEventHeader.changedFields);
            console.log('Record IDs: ', payload.ChangeEventHeader.recordIds);
            if (payload.ChangeEventHeader.changeType === 'UPDATE') {
                console.log('Updated Record Id: ', payload.ChangeEventHeader.recordIds[0]);

                // Example: If it's Account CDC, you can access updated fields
                if (payload.Name) {
                    console.log('Updated Account Name: ', payload.Name);
                }
                if (payload.Phone) {
                    console.log('Updated Account Phone: ', payload.Phone);
                }
            }
            //Platform Event
            // console.log('Action: ', payload.Action_c__c);
            // console.log('Record Id: ', payload.RecordId_c__c);    
            // refreshApex(this.wiredAccountsResult);
        }

        

        subscribe(this.channelName, -1, messageCallback).then(response => {
            this.subscription = response;
            console.log('Subscribed to Channel', response.channel);
        });
    }

    handleUnsubscribe() {
        if (this.subscription && this.subscription.id) {
            unsubscribe(this.subscription, () => {
                console.log('Unsubscribed from channel', this.channelName);
            });
        }
    }

    registerErrorListener() {
        onError(error => {
            console.error('EMP API error: ', error);
        });
    }

    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title, message, variant,
            })
        );
    }
}